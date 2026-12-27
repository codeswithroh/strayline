import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from doodles import Coat
from gallery import entry
from listings import find_animal, wake
from matcher import Matcher
from palette import fur_mix
from store import CHECKPOINT, FEATURES, PETS, read_crop
from waiting import STILL_WAITING, WAITS

CHOSEN = Path(__file__).with_name("chosen.txt")
CREDIT = "PetFinder.my, past listing"
CARD_SHAPE = 4 / 5
ROOM = 1.15
LONGEST_SIDE = 640
NO = 2
FEMALE = 2
GROWN_MONTHS = 6
VACCINE_MONTHS = 2


def need(pet):
    if pet.Sterilized == NO and pet.Age >= GROWN_MONTHS:
        return "spaying" if pet.Gender == FEMALE else "neutering"
    if pet.Vaccinated == NO and pet.Age >= VACCINE_MONTHS:
        return "vaccination"
    return "deworming"


def card_box(size, edges):
    width, height = size
    left, right, top, bottom = edges
    tall = min(max((bottom - top) * ROOM, (right - left) * ROOM / CARD_SHAPE), height, width / CARD_SHAPE)
    wide = tall * CARD_SHAPE
    x = np.clip((left + right - wide) / 2, 0, width - wide)
    y = np.clip((top + bottom - tall) / 2, 0, height - tall)
    return tuple(int(edge) for edge in (x, y, x + wide, y + tall))


def save_card(source, out, pet):
    photo, _, edges = find_animal(source, pet.PetID, pet.species)
    card = photo.crop(card_box(photo.size, edges))
    card.thumbnail((LONGEST_SIDE, LONGEST_SIDE))
    card.save(out / f"{pet.PetID}.webp", quality=78)


def main(source, data, out):
    out.mkdir(parents=True, exist_ok=True)
    wake(data)
    pets = pd.read_csv(data / PETS).merge(pd.read_csv(data / WAITS), on="PetID").set_index("PetID", drop=False).loc[CHOSEN.read_text().split()]
    saved = np.load(data / FEATURES)
    place = {name: i for i, name in enumerate(saved["ids"])}
    features = torch.tensor(saved["features"][[place[name] for name in pets.PetID]].astype(np.float32)).permute(0, 3, 1, 2)
    mixes = np.stack([fur_mix(Coat(*read_crop(data, name)).coloured()) for name in pets.PetID])
    embeddings = Matcher.load(data / CHECKPOINT).see_photos(features, torch.tensor(mixes))
    for pet in pets.itertuples():
        save_card(source, out, pet)
    animals = [entry(mix, embedding, id=pet.PetID, species=pet.species, photo=f"/listings/{pet.PetID}.webp", credit=CREDIT, name=pet.Name.title(),
                     need=need(pet), wait=round(pet.chance, 3), waited=bool(pet.AdoptionSpeed == STILL_WAITING))
               for pet, mix, embedding in zip(pets.itertuples(), mixes, embeddings)]
    (out / "gallery.json").write_text(json.dumps(animals))
    print(f"{len(animals)} listings, {np.mean([animal['waited'] for animal in animals]):.0%} waited past 100 days")


if __name__ == "__main__":
    main(*map(Path, sys.argv[1:4]))
