import { type Grid, paint, SIZE } from "./grid.ts";

export function drawGrid(canvas: HTMLCanvasElement | null, grid: Grid) {
  const context = canvas?.getContext("2d");
  if (!context) return;
  const image = context.createImageData(SIZE, SIZE);
  paint(grid, image);
  context.putImageData(image, 0, 0);
}
