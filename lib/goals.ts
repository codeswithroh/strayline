import type { Animal } from "./gallery.ts";

export type Need = "vaccination" | "deworming" | "neutering" | "spaying";
export type Goal = { name: string; need: string; target: number; raised: number };

export const STEP = 5;
export const PRICES = "https://www.oyen.my/post/vet-cost-malaysia-2026";

const NEEDS: Record<Need, { name: string; need: string; target: Record<Animal["species"], number> }> = {
  vaccination: { name: "Vaccination", need: "a vaccination", target: { cat: 60, dog: 75 } },
  deworming: { name: "Deworming", need: "deworming", target: { cat: 20, dog: 20 } },
  neutering: { name: "Neutering", need: "neutering", target: { cat: 150, dog: 240 } },
  spaying: { name: "Spaying", need: "spaying", target: { cat: 200, dog: 550 } },
};
const KINDS = Object.keys(NEEDS) as Need[];

const seed = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

export function goalFor({ id, species, need }: Pick<Animal, "id" | "species" | "need">): Goal {
  const number = seed(id);
  const chosen = NEEDS[need ?? KINDS[number % KINDS.length]];
  const target = chosen.target[species];
  const steps = target / STEP;
  return { name: chosen.name, need: chosen.need, target, raised: STEP * (1 + (Math.floor(number / 97) % (steps - 2))) };
}

export const amounts = ({ target, raised }: Goal) => {
  const left = target - raised;
  return [...new Set([STEP, STEP * 2, STEP * 4, left])].filter((amount) => amount <= left).sort((a, b) => a - b).slice(-3);
};
