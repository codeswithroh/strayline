import assert from "node:assert/strict";
import { test } from "node:test";
import { blankGrid, decode, encode, flood, isBlank, line, SIZE, stamp } from "../lib/grid.ts";
import { PAPER } from "../lib/palette.ts";

const drawn = () => {
  const grid = blankGrid();
  const corners = [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 300 }, { x: 100, y: 300 }];
  corners.forEach((corner, i) => line(grid, corner, corners[(i + 1) % 4], 6, 0));
  return grid;
};

test("a drawing survives encoding and decoding", () => {
  const grid = drawn();
  assert.deepEqual(decode(encode(grid)), grid);
});

test("fill stays inside a closed outline", () => {
  const grid = drawn();
  flood(grid, { x: 200, y: 200 }, 5);
  assert.equal(grid[200 * SIZE + 200], 5);
  assert.equal(grid[107 * SIZE + 107], 5);
  assert.equal(grid[50 * SIZE + 50], PAPER);
});

test("fill covers the whole page around an outline", () => {
  const grid = drawn();
  flood(grid, { x: 1, y: 1 }, 3);
  for (const [x, y] of [[0, 0], [511, 0], [0, 511], [511, 511], [310, 200]]) assert.equal(grid[y * SIZE + x], 3);
  assert.equal(grid[200 * SIZE + 200], PAPER);
});

test("broken or oversized payloads are rejected", () => {
  for (const text of ["", "8", "z10", "8zzzzz", "8a"]) assert.equal(decode(text), null);
});

test("marks at the edge stay on the page", () => {
  const grid = blankGrid();
  stamp(grid, { x: -2, y: 600 }, 5, 0);
  assert.ok(isBlank(grid));
});
