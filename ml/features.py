import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import tensorflow as tf

from store import FEATURES, crops_dir, read_crop

WEIGHTS = "https://storage.googleapis.com/tensorflow/keras-applications/efficientnet_v2/efficientnetv2-b0_notop.h5"
SIDE = 224
BATCH = 64
BACKGROUND_KEPT = 0.15
BACKGROUND_GREY = 108


def spotlight(data, name):
    photo, mask = read_crop(data, name)
    photo = cv2.resize(photo, (SIDE, SIDE), interpolation=cv2.INTER_AREA).astype(np.float32)
    inside = cv2.resize(mask, (SIDE, SIDE), interpolation=cv2.INTER_AREA)[..., None] / 255.0
    return photo * inside + (photo * BACKGROUND_KEPT + BACKGROUND_GREY) * (1 - inside)


def backbone(data):
    weights = data / "efficientnetv2-b0.h5"
    if not weights.exists():
        urllib.request.urlretrieve(WEIGHTS, weights)
    network = tf.keras.applications.EfficientNetV2B0(include_top=False, weights=str(weights), input_shape=(SIDE, SIDE, 3))
    return tf.function(lambda photos: tf.nn.avg_pool2d(network(photos, training=False), 4, 1, "VALID"))


def main(data):
    names = sorted(path.stem for path in crops_dir(data).glob("*.jpg"))
    batches = [names[i:i + BATCH] for i in range(0, len(names), BATCH)]
    look = backbone(data)
    with ThreadPoolExecutor(2) as pool:
        photos = pool.map(lambda batch: np.stack([spotlight(data, name) for name in batch]), batches)
        features = np.concatenate([look(tf.constant(batch)).numpy().astype(np.float16) for batch in photos])
    np.savez(data / FEATURES, ids=np.array(names), features=features)
    print(features.shape)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
