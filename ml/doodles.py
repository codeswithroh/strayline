import json

import cv2
import numpy as np

from palette import BLACK, DARK_BROWN, DETAIL_CHANNEL, FUR, GREY, PAPER, fur_mix, nearest_crayon

COAT_SIDE = 64
SHEET = 128
INPUT = 64
MARGIN = 0.06
LINE_COLOURS = [BLACK, BLACK, BLACK, GREY, DARK_BROWN]
CLUSTERS = 4
MIN_COAT = 150

cv2.setNumThreads(1)


class Coat:
    def __init__(self, rgb, mask):
        small = cv2.resize(rgb, (COAT_SIDE, COAT_SIDE), interpolation=cv2.INTER_AREA)
        self.inside = cv2.resize(mask, (COAT_SIDE, COAT_SIDE), interpolation=cv2.INTER_AREA) > 127
        if self.inside.sum() < MIN_COAT:
            raise ValueError("animal too small")
        lab = cv2.cvtColor(cv2.GaussianBlur(small, (3, 3), 0), cv2.COLOR_RGB2LAB).astype(np.float32)
        stop = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
        _, labels, self.centres = cv2.kmeans(lab[self.inside], CLUSTERS, None, stop, 2, cv2.KMEANS_PP_CENTERS)
        self.labels = labels[:, 0]

    def coloured(self, centres=None):
        grid = np.full((COAT_SIDE, COAT_SIDE), PAPER, np.uint8)
        grid[self.inside] = nearest_crayon(self.centres if centres is None else centres)[self.labels]
        return grid

    def misremembered(self, rng):
        centres = self.centres.copy()
        centres[:, 0] = np.clip((centres[:, 0] - 20) * rng.uniform(0.95, 1.5) + 20 + rng.uniform(-8, 12), 0, 255)
        centres[:, 1:] = 128 + (centres[:, 1:] - 128) * rng.uniform(0.8, 1.5)
        return self.coloured(centres)


def simplify(grid, inside, sigma):
    ids = [i for i in np.unique(grid) if i != PAPER]
    votes = np.stack([cv2.GaussianBlur((grid == i).astype(np.float32), (0, 0), sigma) for i in ids])
    out = np.array(ids, np.uint8)[votes.argmax(0)]
    out[~inside] = PAPER
    return out


def warp(grid, rng, amount):
    drift = [cv2.resize(rng.normal(0, 1, (4, 4)).astype(np.float32), (SHEET, SHEET), interpolation=cv2.INTER_CUBIC) * amount
             for _ in range(2)]
    angle = rng.normal(0, 0.2)
    scale_x, scale_y = np.exp(rng.normal(0, 0.18, 2)) * rng.uniform(1.0, 1.35)
    flip = rng.choice([-1, 1])
    y, x = np.mgrid[0:SHEET, 0:SHEET].astype(np.float32) - SHEET / 2
    x -= rng.normal(0, 6)
    y -= rng.normal(0, 6)
    map_x = (np.cos(angle) * x - np.sin(angle) * y) * scale_x * flip + SHEET / 2 + drift[0]
    map_y = (np.sin(angle) * x + np.cos(angle) * y) * scale_y + SHEET / 2 + drift[1]
    return cv2.remap(grid, map_x.astype(np.float32), map_y.astype(np.float32), cv2.INTER_NEAREST,
                     borderMode=cv2.BORDER_CONSTANT, borderValue=PAPER)


def hatch(grid, rng):
    strokes = np.zeros((SHEET, SHEET), np.uint8)
    angle = rng.uniform(0, np.pi)
    dx, dy = np.cos(angle), np.sin(angle)
    for offset in np.arange(-SHEET, SHEET, rng.uniform(5, 10)):
        ends = [(SHEET / 2 - dy * offset + side * dx * SHEET, SHEET / 2 + dx * offset + side * dy * SHEET) for side in (-1, 1)]
        start, stop = [(int(px + rng.normal(0, 1.5)), int(py + rng.normal(0, 1.5))) for px, py in ends]
        cv2.line(strokes, start, stop, 1, int(rng.integers(3, 7)))
    return np.where(strokes > 0, grid, PAPER).astype(np.uint8)


def trace(grid, inside, rng):
    contours, _ = cv2.findContours(inside.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    width = int(rng.integers(2, 5))
    for contour in contours:
        if len(contour) >= 12:
            cv2.polylines(grid, [cv2.approxPolyDP(contour, rng.uniform(0.5, 3), True)], True, int(rng.choice(LINE_COLOURS)), width)


def from_photo(coat, colours, rng):
    big = cv2.resize(simplify(colours, coat.inside, rng.uniform(1.0, 4.5)), (SHEET, SHEET), interpolation=cv2.INTER_NEAREST)
    grid = warp(big, rng, rng.uniform(2, 8))
    inside = grid != PAPER
    if rng.random() < 0.3:
        grid = hatch(grid, rng)
    if rng.random() < 0.9:
        trace(grid, inside, rng)
    return grid, inside


def human_outline(strokes, rng):
    scale = rng.uniform(0.33, 0.46)
    extent = np.max([[max(s[0]), max(s[1])] for s in strokes], 0) * scale
    offset = (SHEET - extent) / 2
    lines = np.zeros((SHEET, SHEET), np.uint8)
    width = int(rng.integers(2, 5))
    for stroke in strokes:
        points = np.stack([np.array(stroke[0]) * scale + offset[0], np.array(stroke[1]) * scale + offset[1]], 1)
        cv2.polylines(lines, [points.astype(np.int32)], False, 1, width)
    walls = cv2.dilate(lines, np.ones((5, 5), np.uint8))
    border = np.zeros((SHEET + 2, SHEET + 2), np.uint8)
    for corner in [(0, 0), (SHEET - 1, 0), (0, SHEET - 1), (SHEET - 1, SHEET - 1)]:
        if walls[corner[1], corner[0]] == 0:
            cv2.floodFill(walls, border, corner, 2)
    return lines > 0, walls != 2


def busyness(colours, coat):
    grid = simplify(colours, coat.inside, 1.0)
    edges = (grid[1:] != grid[:-1])[:, 1:] | (grid[:, 1:] != grid[:, :-1])[1:]
    return edges.sum() / coat.inside.sum()


def from_human(coat, colours, strokes, rng):
    lines, inside = human_outline(strokes, rng)
    grid = np.full((SHEET, SHEET), PAPER, np.uint8)
    mix = fur_mix(colours) * np.exp(rng.normal(0, 0.25, len(FUR)))
    mix[mix < 0.06] = 0
    mix /= mix.sum()
    main, *others = [i for i in np.argsort(-mix) if mix[i] > 0]
    grid[inside] = main
    ys, xs = np.where(inside)
    striped = busyness(colours, coat) > 0.5
    for colour in others:
        target = mix[colour] * inside.sum() * rng.uniform(0.6, 1.2)
        marks = np.zeros((SHEET, SHEET), np.uint8)
        for _ in range(12):
            at = rng.integers(len(ys))
            x, y = int(xs[at]), int(ys[at])
            if striped and colour in (BLACK, GREY, DARK_BROWN):
                angle, length = rng.normal(np.pi / 2, 0.4), rng.uniform(5, 14)
                cv2.line(marks, (x, y), (int(x + np.cos(angle) * length), int(y + np.sin(angle) * length)), 1, int(rng.integers(2, 5)))
            else:
                axes = int(rng.uniform(5, 20)), int(rng.uniform(5, 20))
                cv2.ellipse(marks, (x, y), axes, rng.uniform(0, 180), 0, 360, 1, -1)
            if (marks & inside).sum() >= target:
                break
        grid[(marks > 0) & inside] = colour
    if rng.random() < 0.35:
        grid = hatch(grid, rng)
    grid[lines] = int(rng.choice(LINE_COLOURS))
    if rng.random() < 0.5:
        grid, inside = grid[:, ::-1].copy(), inside[:, ::-1]
    return grid, inside


def shrink(grid):
    ys, xs = np.where(grid != PAPER)
    if len(ys) < 20:
        return np.full((INPUT, INPUT), PAPER, np.uint8)
    box = (max(np.ptp(ys), np.ptp(xs)) + 1) * (1 + 2 * MARGIN)
    steps = (np.arange(INPUT) + 0.5) / INPUT * box - box / 2
    rows = np.floor((ys.min() + ys.max() + 1) / 2 + steps).astype(int)
    columns = np.floor((xs.min() + xs.max() + 1) / 2 + steps).astype(int)
    height, width = grid.shape
    small = grid[np.clip(rows, 0, height - 1)][:, np.clip(columns, 0, width - 1)].copy()
    small[(rows < 0) | (rows >= height)] = PAPER
    small[:, (columns < 0) | (columns >= width)] = PAPER
    return small


def doodle(coat, quickdraw_line, rng):
    colours = coat.misremembered(rng)
    if rng.random() < 0.5:
        grid, inside = from_photo(coat, colours, rng)
    else:
        grid, inside = from_human(coat, colours, json.loads(quickdraw_line)["drawing"], rng)
    ys, xs = np.where(inside)
    if len(ys) and rng.random() < 0.6:
        for at in rng.integers(0, len(ys), int(rng.integers(1, 4))):
            colour = DETAIL_CHANNEL if rng.random() < 0.6 else BLACK
            cv2.circle(grid, (int(xs[at]), int(ys[at])), int(rng.integers(2, 5)), colour, -1)
    return shrink(grid)
