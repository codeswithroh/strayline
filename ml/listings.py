import sys
import urllib.request
from functools import partial
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
import pandas as pd
from PIL import Image

from store import PETS, crops_dir, padded_square, save_crop

SEGMENTER = "https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/1/deeplab_v3.tflite"
CLASSES = {"cat": 8, "dog": 12}
SPECIES = {1: "dog", 2: "cat"}
LEAST_SHARE = 0.08
MOST_SHARE = 0.85
WHOLE = 0.85
interpreter = None


def segmenter_file(data):
    return data / "deeplab.tflite"


def wake(data):
    import tensorflow as tf

    global interpreter
    interpreter = tf.lite.Interpreter(str(segmenter_file(data)), num_threads=1)
    interpreter.allocate_tensors()


def classes_in(photo):
    source, result = interpreter.get_input_details()[0], interpreter.get_output_details()[0]
    side = source["shape"][1]
    interpreter.set_tensor(source["index"], (cv2.resize(photo, (side, side)).astype(np.float32) / 127.5 - 1)[None])
    interpreter.invoke()
    return interpreter.get_tensor(result["index"])[0].argmax(-1)


def one_clear_animal(classes, species):
    inside = (classes == CLASSES[species]).astype(np.uint8)
    if not LEAST_SHARE < inside.mean() < MOST_SHARE or inside.sum() < WHOLE * np.isin(classes, list(CLASSES.values())).sum():
        return None
    _, labels, stats, _ = cv2.connectedComponentsWithStats(inside)
    largest = stats[1:, cv2.CC_STAT_AREA].argmax() + 1
    return (labels == largest).astype(np.uint8) * 255 if stats[largest, cv2.CC_STAT_AREA] > WHOLE * inside.sum() else None


def find_animal(source, name, species):
    photo = Image.open(source / "train_images" / f"{name}-1.jpg").convert("RGB")
    mask = one_clear_animal(classes_in(np.asarray(photo)), species)
    if mask is None:
        return None
    mask = Image.fromarray(mask).resize(photo.size, Image.BILINEAR)
    ys, xs = np.where(np.asarray(mask) > 127)
    return photo, mask, (xs.min(), xs.max(), ys.min(), ys.max())


def crop(source, data, pet):
    name, species = pet
    found = find_animal(source, name, species)
    if found is None:
        return None
    photo, mask, edges = found
    save_crop(photo, mask, padded_square(*edges), crops_dir(data) / name)
    return name


def main(source, data):
    crops_dir(data).mkdir(parents=True, exist_ok=True)
    if not segmenter_file(data).exists():
        urllib.request.urlretrieve(SEGMENTER, segmenter_file(data))
    listings = pd.read_csv(source / "train" / "train.csv")
    listings = listings[(listings.Quantity == 1) & (listings.PhotoAmt >= 1)]
    listings = listings.assign(ImageID=listings.PetID, species=listings.Type.map(SPECIES))
    with Pool(initializer=wake, initargs=(data,)) as pool:
        kept = pool.imap_unordered(partial(crop, source, data), zip(listings.ImageID, listings.species), 16)
        kept = {name for name in kept if name}
    listings[listings.ImageID.isin(kept)].to_csv(data / PETS, index=False)
    print(f"{len(kept)} of {len(listings)} listings show one clear animal")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
