import sys
from pathlib import Path

import numpy as np
import pandas as pd

from evaluate import GALLERY, TOP, Contest
from waiting import WAITS

NUDGES = [0, 0.1, 0.2, 0.3, 0.5, 1.0]
REPEATS = 5


def shown(scores, own, repeats, seed=0):
    rng = np.random.default_rng(seed)
    for row, mine in enumerate(own):
        others = np.delete(np.arange(scores.shape[1]), mine)
        for _ in range(repeats):
            gallery = np.append(rng.choice(others, GALLERY - 1, replace=False), mine)
            yield mine, gallery[np.argsort(-scores[row, gallery])[:TOP]]


def main(data):
    contest = Contest(data)
    own = np.arange(len(contest.dog))
    scores = contest.scores(contest.animals.drawings[:, 0], own)["Matcher as on the site"]
    waits = pd.read_csv(data / WAITS).set_index("PetID").loc[contest.animals.ids]
    chance, waited = waits.chance.to_numpy(), waits.waited.to_numpy()
    print(f"{waited.mean():.1%} of these animals waited past 100 days")
    for nudge in NUDGES:
        seen = list(shown(scores + nudge * chance, own, REPEATS))
        first = np.mean([waited[top[0]] for _, top in seen])
        found = np.mean([mine in top for mine, top in seen])
        print(f"nudge {nudge:3.1f}  first match had waited {first:.1%}  right animal in top {TOP} {found:.1%}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
