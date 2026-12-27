from dataclasses import dataclass

import torch

from models import PHOTO_CHANNELS, Photo, Sketch, one_hot

TOLD_WEIGHT = 2
GUESSED_WEIGHT = 0.1
MIX_WEIGHT = 0.1
FEATURE_SCALE = 4


@dataclass
class Scaling:
    mean: torch.Tensor
    spread: torch.Tensor
    basis: torch.Tensor

    @classmethod
    def fit(cls, features):
        mean = features.mean((0, 2, 3), keepdim=True)
        spread = features.std((0, 2, 3), keepdim=True) + 1e-3
        flat = ((features - mean) / spread).permute(0, 2, 3, 1).reshape(-1, features.shape[1])
        basis = torch.linalg.eigh(flat.T @ flat / len(flat))[1][:, -PHOTO_CHANNELS:]
        return cls(mean, spread, basis)

    def __call__(self, features):
        return torch.einsum("nchw,cd->ndhw", (features - self.mean) / self.spread, self.basis) / FEATURE_SCALE


@dataclass
class Matcher:
    sketch: Sketch
    photo: Photo
    scaling: Scaling

    def save(self, path):
        torch.save(dict(sketch=self.sketch.state_dict(), photo=self.photo.state_dict(), **vars(self.scaling)), path)

    @classmethod
    def load(cls, path):
        saved = torch.load(path)
        sketch, photo = Sketch(), Photo()
        sketch.load_state_dict(saved.pop("sketch"))
        photo.load_state_dict(saved.pop("photo"))
        return cls(sketch.eval(), photo.eval(), Scaling(**saved))

    @torch.no_grad()
    def see_photos(self, features, mix):
        return self.photo(self.scaling(features), mix).numpy()

    @torch.no_grad()
    def see_drawings(self, drawings):
        embedding, species = self.sketch(one_hot(drawings))
        return embedding.numpy(), species.softmax(1)[:, 1].numpy()


def overlap(left, right):
    return 1 - abs(left[:, None] - right[None]).sum(2) / 2


def site_scores(seen, dog, mix, animals, animal_dog, animal_mix):
    alike = dog[:, None] * animal_dog[None] + (1 - dog[:, None]) * (1 - animal_dog[None])
    return seen @ animals.T + GUESSED_WEIGHT * alike + MIX_WEIGHT * overlap(mix, animal_mix)
