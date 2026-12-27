import type { Need } from "./goals.ts";
import type { Reading } from "./model.ts";

export type Animal = {
  id: string;
  species: "cat" | "dog";
  photo: string;
  credit: string;
  source?: string;
  name?: string;
  need?: Need;
  wait?: number;
  waited?: boolean;
  mix: number[];
  embedding: number[];
};

export type Match = { animal: Animal; score: number };

const TOLD_WEIGHT = 2;
const GUESSED_WEIGHT = 0.1;
const MIX_WEIGHT = 0.1;
const WAIT_WEIGHT = 0.2;

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
};

const overlap = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.min(a[i], b[i]);
  return sum;
};

export function rank(reading: Reading, animals: Animal[], species?: Animal["species"]): Match[] {
  const dog = species ? Number(species === "dog") : reading.dog;
  const weight = species ? TOLD_WEIGHT : GUESSED_WEIGHT;
  return animals
    .map((animal) => ({
      animal,
      score:
        dot(reading.embedding, animal.embedding) +
        weight * (animal.species === "dog" ? dog : 1 - dog) +
        MIX_WEIGHT * overlap(reading.furMix, animal.mix) +
        WAIT_WEIGHT * (animal.wait ?? 0),
    }))
    .sort((a, b) => b.score - a.score);
}

export function sharedColours(reading: Reading, animal: Animal, limit = 3): number[] {
  return animal.mix
    .map((share, id) => ({ id, share: Math.min(share, reading.furMix[id]) }))
    .filter(({ share }) => share > 0.08)
    .sort((a, b) => b.share - a.share)
    .slice(0, limit)
    .map(({ id }) => id);
}
