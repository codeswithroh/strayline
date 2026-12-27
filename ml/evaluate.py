import sys
from pathlib import Path

import numpy as np

from matcher import MIX_WEIGHT, TOLD_WEIGHT, Matcher, overlap, site_scores
from palette import fur_mix
from store import CHECKPOINT, Examples

GALLERY = 200
TOP = 10


def hits(scores, own, repeats, seed=0, top=TOP):
    rng = np.random.default_rng(seed)
    found = np.zeros(len(own))
    for row, (score, mine) in enumerate(zip(scores, own)):
        others = np.delete(score, mine)
        for _ in range(repeats):
            shown = rng.choice(others, GALLERY - 1, replace=False)
            higher, level = (shown > score[mine]).sum(), (shown == score[mine]).sum()
            found[row] += np.clip((top - higher) / (level + 1), 0, 1)
    return found / repeats


class Contest:
    def __init__(self, data):
        self.animals = Examples(data, held_out=True)
        self.matcher = Matcher.load(data / CHECKPOINT)
        self.dog = self.animals.dog.numpy()
        self.mix = self.animals.mix.numpy()
        self.embeddings = self.matcher.see_photos(self.animals.features, self.animals.mix)

    def scores(self, drawings, own):
        seen, dog = self.matcher.see_drawings(drawings)
        mix = np.stack([fur_mix(drawing) for drawing in drawings.numpy()])
        same = (self.dog[own][:, None] == self.dog[None]).astype(float)
        colours = overlap(mix, self.mix)
        learned = seen @ self.embeddings.T
        return {
            "Random": np.zeros_like(same),
            "True species": same,
            "True species and main colour": same + 0.5 * (mix.argmax(1)[:, None] == self.mix.argmax(1)[None]),
            "True species and colour mix": 2 * same + colours,
            "Matcher, drawing alone": learned,
            "Matcher as on the site": site_scores(seen, dog, mix, self.embeddings, self.dog, self.mix),
            "Matcher, species corrected": learned + TOLD_WEIGHT * same + MIX_WEIGHT * colours,
        }


def main(data):
    contest = Contest(data)
    own = np.arange(len(contest.dog))
    for name, scores in contest.scores(contest.animals.drawings[:, 0], own).items():
        print(f"{name:32s}{hits(scores, own, 3).mean():7.1%}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
