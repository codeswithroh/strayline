import sys
import urllib.request
from functools import partial
from itertools import islice
from multiprocessing import Pool
from pathlib import Path

import numpy as np

from doodles import Coat, doodle
from palette import fur_mix
from store import drawings_file, read_crop, split_pets

QUICK_DRAW = "https://storage.googleapis.com/quickdraw_dataset/full/simplified/{}.ndjson"
PER_SPECIES = 40_000
PER_PHOTO = {False: 20, True: 4}
TRAINING_STROKES = 0.9
LEAST_COLOUR = 6


def strokes(species, held_out):
    with urllib.request.urlopen(QUICK_DRAW.format(species)) as stream:
        lines = [line.decode() for line in islice(stream, PER_SPECIES)]
    cut = int(len(lines) * TRAINING_STROKES)
    return lines[cut:] if held_out else lines[:cut]


def pick(rng, lines, count):
    return [lines[place] for place in rng.choice(len(lines), count)]


def draw_pet(data, job):
    seed, name, species, outlines = job
    rng = np.random.default_rng(seed)
    photo, mask = read_crop(data, name)
    if np.ptp(photo[::4, ::4].astype(int), axis=2).mean() < LEAST_COLOUR:
        return None
    try:
        coat = Coat(photo, mask)
    except ValueError:
        return None
    return name, species, fur_mix(coat.coloured()), np.stack([doodle(coat, outline, rng) for outline in outlines])


def main(data, held_out):
    outlines = {species: strokes(species, held_out) for species in ("cat", "dog")}
    rng = np.random.default_rng(int(held_out))
    jobs = [(seed, pet.ImageID, pet.species, pick(rng, outlines[pet.species], PER_PHOTO[held_out]))
            for seed, pet in enumerate(split_pets(data, held_out).itertuples())]
    with Pool() as pool:
        drawn = [result for result in pool.imap(partial(draw_pet, data), jobs, 32) if result]
    ids, species, mix, drawings = zip(*drawn)
    np.savez(drawings_file(data, held_out), ids=np.array(ids), species=np.array(species), mix=np.stack(mix), drawings=np.stack(drawings))
    print(len(ids), "photos drawn")


if __name__ == "__main__":
    for part in (False, True):
        main(Path(sys.argv[1]), part)
