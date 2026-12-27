export type Crayon = { id: number; name: string; hex: string; fur: boolean };

export const FUR_COUNT = 8;
export const PAPER = 8;
export const PAPER_HEX = "#bcd8e4";

const DETAIL_START = 9;

const fur = [
  ["Black", "#1c1b1f"],
  ["Grey", "#6b6b70"],
  ["Light grey", "#b9b9bd"],
  ["White", "#ffffff"],
  ["Cream", "#ead9b8"],
  ["Ginger", "#d98236"],
  ["Brown", "#8a5a33"],
  ["Dark brown", "#4b2f20"],
] as const;

const details = [
  ["Pink", "#f08ba4"],
  ["Green", "#5f9e52"],
  ["Blue", "#2f6fd6"],
  ["Red", "#e0442f"],
] as const;

export const CRAYONS: Crayon[] = [
  ...fur.map(([name, hex], id) => ({ id, name, hex, fur: true })),
  ...details.map(([name, hex], i) => ({ id: DETAIL_START + i, name, hex, fur: false })),
];

export const MAX_ID = DETAIL_START + details.length - 1;

export const toRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

export const RGB_BY_ID: [number, number, number][] = Array.from({ length: MAX_ID + 1 }, (_, id) =>
  toRgb(CRAYONS.find((c) => c.id === id)?.hex ?? PAPER_HEX),
);
