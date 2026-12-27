import io
import sys
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pandas as pd
from PIL import Image

from store import PETS, crops_dir

STORAGE = "https://storage.googleapis.com/openimages"
BOXES = f"{STORAGE}/v6/oidv6-train-annotations-bbox.csv"
SEGMENTS = f"{STORAGE}/v5/train-annotations-object-segmentation.csv"
IMAGES = f"{STORAGE}/2018_04/train/train-images-boxable-with-rotation.csv"
PHOTO = "https://open-images-dataset.s3.amazonaws.com/train/{}.jpg"
MASKS = STORAGE + "/v5/train-masks/train-masks-{}.zip"
SPECIES = {"/m/01yrx": "cat", "/m/0bt9lr": "dog"}
LICENCE = "https://creativecommons.org/licenses/by/2.0/"
SHARDS = "0123456789abcdef"
SIDE = 256
PADDING = 1.12
ATTEMPTS = 3


def rows(url, keep):
    return pd.concat(keep(chunk) for chunk in pd.read_csv(url, chunksize=500_000))


def of_pets(table):
    return table[table.LabelName.isin(SPECIES)]


def alone_and_large(boxes):
    group = boxes.groupby("ImageID")
    single = group.ImageID.transform("size") == 1
    real = (boxes.IsGroupOf == 0) & (boxes.IsDepiction == 0)
    width, height = boxes.XMax - boxes.XMin, boxes.YMax - boxes.YMin
    return boxes[single & real & (width * height).between(0.12, 0.85) & (width > 0.3) & (height > 0.3) & (boxes.IsTruncated == 0)]


def choose():
    boxes = alone_and_large(rows(BOXES, of_pets))
    segments = rows(SEGMENTS, of_pets)
    segments = segments[segments.groupby("ImageID").ImageID.transform("size") == 1][["ImageID", "MaskPath"]]
    images = rows(IMAGES, lambda table: table[table.ImageID.isin(boxes.ImageID)])
    images = images[images.License == LICENCE][["ImageID", "Author", "OriginalLandingURL", "License"]]
    pets = boxes.merge(segments, on="ImageID").merge(images, on="ImageID")
    return pets.assign(species=pets.LabelName.map(SPECIES))


def download(url):
    for attempt in range(ATTEMPTS):
        try:
            return urllib.request.urlopen(url, timeout=30).read()
        except OSError:
            if attempt == ATTEMPTS - 1:
                raise


def square(pet, width, height):
    left, right, top, bottom = pet.XMin * width, pet.XMax * width, pet.YMin * height, pet.YMax * height
    half = max(right - left, bottom - top) * PADDING / 2
    x, y = (left + right) / 2, (top + bottom) / 2
    return tuple(int(v) for v in (x - half, y - half, x + half, y + half))


def crop(pet, mask_bytes, folder):
    photo = Image.open(io.BytesIO(download(PHOTO.format(pet.ImageID)))).convert("RGB")
    mask = Image.open(io.BytesIO(mask_bytes)).convert("L").resize(photo.size, Image.BILINEAR)
    box = square(pet, *photo.size)
    photo.crop(box).resize((SIDE, SIDE), Image.LANCZOS).save(folder / f"{pet.ImageID}.jpg", quality=92)
    mask.crop(box).resize((SIDE, SIDE), Image.BILINEAR).save(folder / f"{pet.ImageID}.png")


def fetch(shard, pets, folder):
    wanted = list(pets[pets.ImageID.str.startswith(shard)].itertuples())
    with zipfile.ZipFile(io.BytesIO(download(MASKS.format(shard)))) as archive, ThreadPoolExecutor(12) as pool:
        masks = [archive.read(pet.MaskPath) for pet in wanted]
        list(pool.map(lambda pair: crop(*pair, folder), zip(wanted, masks)))
    print(shard, len(wanted), flush=True)


def main(data):
    folder = crops_dir(data)
    folder.mkdir(parents=True, exist_ok=True)
    pets = choose()
    pets.to_csv(data / PETS, index=False)
    for shard in SHARDS:
        fetch(shard, pets, folder)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
