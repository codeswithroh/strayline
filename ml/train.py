import math
import sys
import time
from pathlib import Path

import torch
import torch.nn.functional as F

from matcher import Matcher, Scaling
from models import Photo, Sketch, one_hot
from store import CHECKPOINT, Examples

STEPS = 3600
BATCH = 256
PEAK_RATE = 2e-3
SPECIES_LOSS = 0.3
SMOOTHING = 0.05
FIRST_TEMPERATURE = 2.5


def rate(step, steps):
    return PEAK_RATE * max(0.02, 0.5 * (1 + math.cos(math.pi * step / steps)))


def loss_of(sketch, photo, temperature, drawings, features, mix, dog):
    seen, species = sketch(one_hot(drawings))
    agreement = seen @ photo(features, mix).T * temperature.exp()
    own = torch.arange(len(drawings))
    both_ways = [F.cross_entropy(table, own, label_smoothing=SMOOTHING) for table in (agreement, agreement.T)]
    return sum(both_ways) / 2 + SPECIES_LOSS * F.cross_entropy(species, dog)


def main(data, steps=STEPS):
    torch.manual_seed(0)
    examples = Examples(data, held_out=False)
    scaling = Scaling.fit(examples.features)
    features = scaling(examples.features)
    sketch, photo = Sketch(), Photo()
    temperature = torch.nn.Parameter(torch.tensor(FIRST_TEMPERATURE))
    learned = [*sketch.parameters(), *photo.parameters(), temperature]
    optimiser = torch.optim.AdamW(learned, PEAK_RATE, weight_decay=0.05)
    started = time.time()
    for step in range(steps):
        optimiser.param_groups[0]["lr"] = rate(step, steps)
        pick = torch.randperm(len(features))[:BATCH]
        drawings = examples.drawings[pick, torch.randint(0, examples.drawings.shape[1], (len(pick),))]
        if step % 2:
            drawings = drawings.flip(2)
        loss = loss_of(sketch, photo, temperature, drawings, features[pick], examples.mix[pick], examples.dog[pick])
        optimiser.zero_grad()
        loss.backward()
        torch.nn.utils.clip_grad_norm_(learned, 1.0)
        optimiser.step()
        if (step + 1) % 400 == 0:
            print(step + 1, round(loss.item(), 3), round(time.time() - started), flush=True)
    Matcher(sketch, photo, scaling).save(data / CHECKPOINT)


if __name__ == "__main__":
    main(Path(sys.argv[1]), *map(int, sys.argv[2:]))
