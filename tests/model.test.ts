import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { blankGrid, line } from "../lib/grid.ts";
import { read, readModel, shrink } from "../lib/model.ts";

const file = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const json = (path: string) => JSON.parse(file(path).toString());
const weights = file("public/model/sketch.bin");
const model = readModel(json("public/model/sketch.json"), weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength) as ArrayBuffer);

test("the browser model gives the same readings as the trained one", () => {
  for (const { small, embedding, dog } of json("tests/fixtures/readings.json")) {
    const reading = read(model, Uint8Array.from(small));
    const worst = Math.max(...embedding.map((value: number, i: number) => Math.abs(value - reading.embedding[i])));
    assert.ok(worst < 0.01, `embedding off by ${worst}`);
    assert.ok(Math.abs(dog - reading.dog) < 0.02);
  }
});

test("an empty page has nothing to read", () => assert.equal(shrink(blankGrid()), null));

test("where on the page you draw does not matter", () => {
  const at = (offset: number) => {
    const grid = blankGrid();
    line(grid, { x: 60 + offset, y: 80 + offset }, { x: 200 + offset, y: 160 + offset }, 10, 0);
    return shrink(grid);
  };
  assert.deepEqual(at(0), at(128));
});

test("one reading takes under 60 ms", () => {
  const { small } = json("tests/fixtures/readings.json")[0];
  read(model, Uint8Array.from(small));
  const start = performance.now();
  for (let i = 0; i < 10; i++) read(model, Uint8Array.from(small));
  const each = (performance.now() - start) / 10;
  console.log(`reading takes ${each.toFixed(1)} ms`);
  assert.ok(each < 60);
});
