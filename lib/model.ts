import { FUR_COUNT, PAPER } from "./palette.ts";
import { type Grid, SIZE } from "./grid.ts";

const INPUT = 64;
const MARGIN = 0.06;
const MIN_MARKS = 20;
const CHANNELS = 10;
const DETAIL = 9;

type ConvSpec = { kind: "conv"; inputs: number; outputs: number; kernel: number; stride: number; depthwise: boolean };
type LinearSpec = { kind: "linear"; inputs: number; outputs: number };
export type ModelSpec = { convs: ConvSpec[]; embed: LinearSpec[]; species: LinearSpec };

type Layer<S> = S & { weight: Float32Array; bias: Float32Array };
type Tensor = { data: Float32Array; channels: number; size: number };
export type Model = { convs: Layer<ConvSpec>[]; embed: Layer<LinearSpec>[]; species: Layer<LinearSpec> };
export type Reading = { embedding: Float32Array; dog: number; furMix: Float32Array };

const halfToFloat = (half: number) => {
  const sign = half & 0x8000 ? -1 : 1;
  const exponent = (half >> 10) & 0x1f;
  const fraction = half & 0x3ff;
  return exponent ? sign * 2 ** (exponent - 15) * (1 + fraction / 1024) : sign * 2 ** -14 * (fraction / 1024);
};

export function readModel(spec: ModelSpec, buffer: ArrayBuffer): Model {
  const halves = new Uint16Array(buffer);
  let at = 0;
  const take = (length: number) => {
    const values = Float32Array.from(halves.subarray(at, at + length), halfToFloat);
    at += length;
    return values;
  };
  const withWeights = <S extends ConvSpec | LinearSpec>(layer: S): Layer<S> => {
    const size =
      layer.kind === "conv"
        ? layer.outputs * layer.kernel ** 2 * (layer.depthwise ? 1 : layer.inputs)
        : layer.outputs * layer.inputs;
    return { ...layer, weight: take(size), bias: take(layer.outputs) };
  };
  return { convs: spec.convs.map(withWeights), embed: spec.embed.map(withWeights), species: withWeights(spec.species) };
}

export function shrink(grid: Grid, side = SIZE): Uint8Array | null {
  let top = side, bottom = -1, left = side, right = -1, marks = 0;
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      if (grid[y * side + x] === PAPER) continue;
      marks++;
      top = Math.min(top, y);
      bottom = y;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  if (marks < MIN_MARKS) return null;
  const span = Math.max(bottom - top, right - left) + 1;
  const box = span * (1 + 2 * MARGIN);
  const originY = (top + bottom + 1) / 2 - box / 2;
  const originX = (left + right + 1) / 2 - box / 2;
  const small = new Uint8Array(INPUT * INPUT).fill(PAPER);
  for (let row = 0; row < INPUT; row++) {
    const y = Math.floor(originY + ((row + 0.5) / INPUT) * box);
    if (y < 0 || y >= side) continue;
    for (let column = 0; column < INPUT; column++) {
      const x = Math.floor(originX + ((column + 0.5) / INPUT) * box);
      if (x >= 0 && x < side) small[row * INPUT + column] = Math.min(grid[y * side + x], DETAIL);
    }
  }
  return small;
}

function convolve({ data, size }: Tensor, layer: Layer<ConvSpec>): Tensor {
  const { inputs, outputs, kernel, stride, depthwise, weight, bias } = layer;
  const pad = kernel >> 1;
  const next = Math.ceil(size / stride);
  const out = new Float32Array(outputs * next * next);
  const sources = depthwise ? 1 : inputs;
  for (let o = 0; o < outputs; o++) {
    const base = o * next * next;
    out.fill(bias[o], base, base + next * next);
    for (let s = 0; s < sources; s++) {
      const plane = (depthwise ? o : s) * size * size;
      for (let ky = 0; ky < kernel; ky++) {
        for (let kx = 0; kx < kernel; kx++) {
          const w = weight[((o * sources + s) * kernel + ky) * kernel + kx];
          for (let y = 0; y < next; y++) {
            const sy = y * stride + ky - pad;
            if (sy < 0 || sy >= size) continue;
            const row = plane + sy * size;
            for (let x = 0; x < next; x++) {
              const sx = x * stride + kx - pad;
              if (sx >= 0 && sx < size) out[base + y * next + x] += w * data[row + sx];
            }
          }
        }
      }
    }
  }
  return { data: out, channels: outputs, size: next };
}

const relu = (values: Float32Array) => {
  for (let i = 0; i < values.length; i++) if (values[i] < 0) values[i] = 0;
  return values;
};

function multiply(input: Float32Array, { inputs, outputs, weight, bias }: Layer<LinearSpec>) {
  const out = bias.slice();
  for (let o = 0; o < outputs; o++) for (let i = 0; i < inputs; i++) out[o] += weight[o * inputs + i] * input[i];
  return out;
}

function pool({ data, channels, size }: Tensor) {
  const half = size / 2;
  const means = new Float32Array(channels * 4);
  const peaks = new Float32Array(channels).fill(-Infinity);
  for (let c = 0; c < channels; c++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const value = data[(c * size + y) * size + x];
        means[c * 4 + (y >= half ? 2 : 0) + (x >= half ? 1 : 0)] += value / (half * half);
        if (value > peaks[c]) peaks[c] = value;
      }
    }
  }
  return [means, peaks];
}

const join = (parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

function shares(small: Uint8Array) {
  const counts = new Float32Array(CHANNELS);
  for (const id of small) counts[id] += 1 / small.length;
  const fur = counts.subarray(0, FUR_COUNT).reduce((sum, share) => sum + share, 0);
  return counts.map((share, id) => (id < FUR_COUNT ? share / (fur + 1e-4) : share));
}

export function read(model: Model, small: Uint8Array): Reading {
  const input = new Float32Array(CHANNELS * small.length);
  small.forEach((id, i) => {
    input[id * small.length + i] = 1;
  });
  let tensor: Tensor = { data: input, channels: CHANNELS, size: INPUT };
  for (const layer of model.convs) {
    tensor = convolve(tensor, layer);
    relu(tensor.data);
  }
  const mix = shares(small);
  const features = join([...pool(tensor), mix]);
  const [first, second] = model.embed;
  const embedding = multiply(relu(multiply(features, first)), second);
  const length = Math.hypot(...embedding);
  const [cat, dog] = multiply(features, model.species);
  return { embedding: embedding.map((value) => value / length), dog: 1 / (1 + Math.exp(cat - dog)), furMix: mix.slice(0, FUR_COUNT) };
}
