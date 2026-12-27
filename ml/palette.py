import cv2
import numpy as np

FUR = np.array([[28, 27, 31], [107, 107, 112], [185, 185, 189], [255, 255, 255],
                [234, 217, 184], [217, 130, 54], [138, 90, 51], [75, 47, 32]], np.uint8)
BLACK, GREY, DARK_BROWN = 0, 1, 7
PAPER = 8
DETAIL_CHANNEL = 9
CHANNELS = 10
LAB_WEIGHT = np.array([0.75, 1.25, 1.25], np.float32)
FUR_LAB = cv2.cvtColor(FUR[None], cv2.COLOR_RGB2LAB)[0].astype(np.float32)


def nearest_crayon(lab):
    return (((lab[:, None] - FUR_LAB[None]) * LAB_WEIGHT) ** 2).sum(-1).argmin(1)


def fur_mix(grid):
    counts = np.bincount(grid.ravel(), minlength=CHANNELS)[:len(FUR)].astype(np.float32)
    return counts / max(counts.sum(), 1)
