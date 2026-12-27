import type { Animal } from "./gallery.ts";

export type Goal = { name: string; need: string; target: number; raised: number };

export const STEP = 5;

const NEEDS = [
  { name: "Vaccination", need: "a vaccination", target: 60 },
  { name: "Deworming", need: "deworming", target: 30 },
  { name: "Flea treatment", need: "flea treatment", target: 40 },
  { name: "Microchip", need: "a microchip", target: 50 },
];

const seed = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

export function exampleGoal({ id }: Pick<Animal, "id">): Goal {
  const number = seed(id);
  const need = NEEDS[number % NEEDS.length];
  const steps = need.target / STEP;
  return { ...need, raised: STEP * (1 + (Math.floor(number / 97) % (steps - 2))) };
}

export const amounts = ({ target, raised }: Goal) => {
  const left = target - raised;
  return [...new Set([STEP, STEP * 2, STEP * 4, left])].filter((amount) => amount <= left).sort((a, b) => a - b).slice(-3);
};
