import json
import sys
from pathlib import Path

import numpy as np
import torch

from models import DETAIL_CHANNEL, Sketch, one_hot

ROOT = Path(__file__).resolve().parent.parent


def fused_convs(model):
    layers = [m for m in model.features.modules() if isinstance(m, (torch.nn.Conv2d, torch.nn.BatchNorm2d))]
    for conv, norm in zip(layers[::2], layers[1::2]):
        scale = norm.weight / torch.sqrt(norm.running_var + norm.eps)
        weight = conv.weight * scale.view(-1, 1, 1, 1)
        spec = dict(kind="conv", inputs=conv.in_channels, outputs=conv.out_channels, kernel=conv.kernel_size[0],
                    stride=conv.stride[0], depthwise=conv.groups > 1)
        yield spec, weight, norm.bias - norm.running_mean * scale


def linear(layer):
    return dict(kind="linear", inputs=layer.in_features, outputs=layer.out_features), layer.weight, layer.bias


def main(checkpoint, drawings):
    model = Sketch()
    model.load_state_dict(torch.load(checkpoint)["sketch"])
    model.eval()
    convs = list(fused_convs(model))
    embed = [linear(m) for m in model.embed if isinstance(m, torch.nn.Linear)]
    species = linear(model.species)
    layers = [*convs, *embed, species]
    blob = np.concatenate([t.detach().numpy().ravel() for _, w, b in layers for t in (w, b)]).astype("<f2")
    out = ROOT / "public" / "model"
    (out / "sketch.bin").write_bytes(blob.tobytes())
    (out / "sketch.json").write_text(json.dumps(dict(convs=[c[0] for c in convs], embed=[e[0] for e in embed], species=species[0])))
    samples = torch.tensor(np.load(drawings)["drawings"][:6, 0]).clamp(max=DETAIL_CHANNEL)
    with torch.no_grad():
        embedding, kind = model(one_hot(samples))
    fixture = [dict(small=s.flatten().tolist(), embedding=e.tolist(), dog=k.softmax(0)[1].item())
               for s, e, k in zip(samples, embedding, kind)]
    (ROOT / "tests" / "fixtures" / "readings.json").write_text(json.dumps(fixture))
    print(len(blob), "weights")


if __name__ == "__main__":
    main(*sys.argv[1:])
