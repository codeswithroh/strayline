import cv2
import numpy as np
import pandas as pd
import torch
from PIL import Image

PETS = "pets.csv"
FEATURES = "features.npz"
CHECKPOINT = "matcher.pt"
HELD_OUT = 0.2
SPLIT_SEED = 7
CROP_SIDE = 256
PADDING = 1.12


def crops_dir(data):
    return data / "crops"


def drawings_file(data, held_out):
    return data / ("drawings-test.npz" if held_out else "drawings-train.npz")


def padded_square(left, right, top, bottom):
    half = max(right - left, bottom - top) * PADDING / 2
    x, y = (left + right) / 2, (top + bottom) / 2
    return tuple(int(v) for v in (x - half, y - half, x + half, y + half))


def save_crop(photo, mask, box, path):
    photo.crop(box).resize((CROP_SIDE, CROP_SIDE), Image.LANCZOS).save(f"{path}.jpg", quality=92)
    mask.crop(box).resize((CROP_SIDE, CROP_SIDE), Image.BILINEAR).save(f"{path}.png")


def read_crop(data, name):
    path = crops_dir(data) / name
    return cv2.imread(f"{path}.jpg")[:, :, ::-1].copy(), cv2.imread(f"{path}.png", cv2.IMREAD_GRAYSCALE)


def split_pets(data, held_out):
    pets = pd.read_csv(data / PETS)
    if "IsTruncated" in pets:
        pets = pets[pets.IsTruncated == 0]
    pets = pets.sort_values("ImageID").sample(frac=1, random_state=SPLIT_SEED)
    cut = int(len(pets) * (1 - HELD_OUT))
    return pets[cut:] if held_out else pets[:cut]


class Examples:
    def __init__(self, data, held_out):
        drawn = np.load(drawings_file(data, held_out))
        saved = np.load(data / FEATURES)
        place = {name: i for i, name in enumerate(saved["ids"])}
        features = saved["features"][[place[name] for name in drawn["ids"]]].astype(np.float32)
        self.ids = drawn["ids"]
        self.dog = torch.tensor((drawn["species"] == "dog").astype(int))
        self.mix = torch.tensor(drawn["mix"])
        self.drawings = torch.tensor(drawn["drawings"])
        self.features = torch.tensor(features).permute(0, 3, 1, 2)
