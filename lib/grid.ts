import { PAPER, RGB_BY_ID } from "./palette.ts";

export const SIZE = 512;
export type Grid = Uint8Array;
export type Point = { x: number; y: number };

export const blankGrid = (): Grid => new Uint8Array(SIZE * SIZE).fill(PAPER);

export const isBlank = (grid: Grid) => grid.every((id) => id === PAPER);

export function stamp(grid: Grid, { x, y }: Point, radius: number, id: number) {
  const top = Math.max(0, Math.ceil(y - radius));
  const bottom = Math.min(SIZE - 1, Math.floor(y + radius));
  for (let row = top; row <= bottom; row++) {
    const half = Math.sqrt(radius * radius - (row - y) ** 2);
    const from = Math.max(0, Math.ceil(x - half));
    const to = Math.min(SIZE, Math.floor(x + half) + 1);
    if (from < to) grid.fill(id, row * SIZE + from, row * SIZE + to);
  }
}

export function line(grid: Grid, a: Point, b: Point, radius: number, id: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, radius / 3)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    stamp(grid, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, radius, id);
  }
}

export function flood(grid: Grid, start: Point, id: number) {
  const x0 = Math.floor(start.x);
  const y0 = Math.floor(start.y);
  if (x0 < 0 || y0 < 0 || x0 >= SIZE || y0 >= SIZE) return;
  const from = grid[y0 * SIZE + x0];
  if (from === id) return;
  const stack = [y0 * SIZE + x0];
  while (stack.length) {
    const cell = stack.pop()!;
    if (grid[cell] !== from) continue;
    const row = Math.floor(cell / SIZE) * SIZE;
    let left = cell;
    while (left > row && grid[left - 1] === from) left--;
    let right = cell;
    while (right < row + SIZE - 1 && grid[right + 1] === from) right++;
    grid.fill(id, left, right + 1);
    for (const next of [-SIZE, SIZE]) {
      for (let i = left; i <= right; i++) {
        if (grid[i + next] === from && (i === left || grid[i + next - 1] !== from)) stack.push(i + next);
      }
    }
  }
}

const grain = Float32Array.from({ length: SIZE * SIZE }, (_, i) => {
  const n = Math.sin((i % SIZE) * 12.9898 + Math.floor(i / SIZE) * 78.233) * 43758.5453;
  return (n - Math.floor(n)) * 18 - 9;
});

export function paint(grid: Grid, image: ImageData) {
  const { data } = image;
  for (let i = 0; i < grid.length; i++) {
    const id = grid[i];
    const [r, g, b] = RGB_BY_ID[id];
    const n = id === PAPER ? grain[i] * 0.35 : grain[i];
    data[i * 4] = r + n;
    data[i * 4 + 1] = g + n;
    data[i * 4 + 2] = b + n;
    data[i * 4 + 3] = 255;
  }
}

export function encode(grid: Grid): string {
  const runs: string[] = [];
  let from = 0;
  for (let i = 1; i <= grid.length; i++) {
    if (i === grid.length || grid[i] !== grid[from]) {
      runs.push(grid[from].toString(36) + (i - from).toString(36));
      from = i;
    }
  }
  return runs.join(",");
}

export function decode(text: string): Grid | null {
  const grid = blankGrid();
  let at = 0;
  for (const run of text.split(",")) {
    const id = parseInt(run[0], 36);
    const length = parseInt(run.slice(1), 36);
    if (!(id < RGB_BY_ID.length) || !(length > 0) || at + length > grid.length) return null;
    grid.fill(id, at, at + length);
    at += length;
  }
  return at === grid.length ? grid : null;
}
