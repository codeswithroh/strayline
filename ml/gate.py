import json
import sys
from pathlib import Path

import numpy as np
import torch

from doodles import shrink
from evaluate import Contest, hits
from palette import PAPER

SHEET = 512
LEAST_DRAWINGS = 30
LEAST_HITS = 0.35
LEAST_LEAD = 0.10
LEAST_SECONDS = 5
REPEATS = 200
RESAMPLES = 10_000
MATCHER = "Matcher as on the site"
BASELINE = "True species and main colour"


def decode(text):
    runs = [(int(run[0], 36), int(run[1:], 36)) for run in text.split(",")]
    return np.repeat([colour for colour, _ in runs], [length for _, length in runs]).astype(np.uint8).reshape(SHEET, SHEET)


def counts(entry, ours):
    return entry["drawer"] not in ours and entry["seconds"] >= LEAST_SECONDS and (decode(entry["grid"]) != PAPER).any()


def main(data, entries, ours):
    entries = [entry for entry in json.loads(entries.read_text()) if counts(entry, ours)]
    contest = Contest(data)
    place = {name: i for i, name in enumerate(contest.animals.ids)}
    own = np.array([place[entry["photo"]] for entry in entries])
    drawings = torch.tensor(np.stack([shrink(decode(entry["grid"])) for entry in entries]))
    found = {name: hits(scores, own, REPEATS) for name, scores in contest.scores(drawings, own).items()}
    for name, each in found.items():
        print(f"{name:32s}{each.mean():7.1%}")
    lead = found[MATCHER] - found[BASELINE]
    resampled = np.random.default_rng(0).choice(lead, (RESAMPLES, len(lead))).mean(1)
    low, high = np.quantile(resampled, [0.05, 0.95])
    passed = len(entries) >= LEAST_DRAWINGS and found[MATCHER].mean() >= LEAST_HITS and lead.mean() >= LEAST_LEAD and low > 0
    print(f"{len(entries)} drawings by {len({entry['drawer'] for entry in entries})} drawers")
    print(f"Lead over the baseline {lead.mean():.1%}, 90% interval {low:.1%} to {high:.1%}")
    print("PASS" if passed else "FAIL" if len(entries) >= LEAST_DRAWINGS else "NOT ENOUGH DRAWINGS YET")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), set(sys.argv[3:]))
