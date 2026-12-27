import { blankGrid, flood, type Grid, line, type Point } from "./grid.ts";

type Stroke = { crayon: number; radius: number; points: [number, number][] };
type Fill = { crayon: number; at: [number, number] };
export type Mark = Stroke | Fill;

const FILL_COST = 40;
const point = ([x, y]: [number, number]): Point => ({ x, y });
const isFill = (mark: Mark): mark is Fill => "at" in mark;

const lengths = (mark: Mark) =>
  isFill(mark)
    ? [FILL_COST]
    : mark.points.slice(1).map(([x, y], i) => Math.hypot(x - mark.points[i][0], y - mark.points[i][1]) + 1);

export type Script = { marks: Mark[]; total: number };

export const script = (marks: Mark[]): Script => ({
  marks,
  total: marks.flatMap(lengths).reduce((sum, length) => sum + length, 0),
});

export function replay({ marks, total }: Script, progress: number): { grid: Grid; tip: Point | null } {
  const grid = blankGrid();
  let left = Math.max(0, Math.min(1, progress)) * total;
  let tip: Point | null = null;
  for (const mark of marks) {
    const steps = lengths(mark);
    for (let i = 0; i < steps.length; i++) {
      if (left <= 0) return { grid, tip };
      if (isFill(mark)) {
        tip = point(mark.at);
        if (left >= FILL_COST) flood(grid, tip, mark.crayon);
      } else {
        const a = point(mark.points[i]);
        const b = point(mark.points[i + 1]);
        const share = Math.min(1, left / steps[i]);
        tip = { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
        line(grid, a, tip, mark.radius, mark.crayon);
      }
      left -= steps[i];
    }
  }
  return { grid, tip };
}

const curve = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 18): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });

const BLACK = 0;
const WHITE = 3;
const PINK = 9;
const GREEN = 10;

export const TUXEDO: Script = script([
  { crayon: BLACK, radius: 8, points: [[176, 150], [166, 46], [232, 100], [286, 98], [346, 40], [344, 150], ...curve(258, 172, 88, 76, -10, 190), [176, 150]] },
  { crayon: BLACK, radius: 8, points: curve(258, 356, 104, 120, -68, 248, 30) },
  { crayon: BLACK, radius: 15, points: [[350, 430], [402, 440], [440, 410], [436, 360], [410, 344]] },
  { crayon: BLACK, at: [258, 140] },
  { crayon: BLACK, at: [258, 330] },
  { crayon: WHITE, radius: 20, points: [[256, 286], [236, 330], [240, 392], [262, 424], [282, 388], [282, 330], [260, 290], [260, 390]] },
  { crayon: WHITE, radius: 14, points: [[238, 212], [258, 200], [280, 212], [258, 226], [240, 214]] },
  { crayon: WHITE, radius: 12, points: [[196, 464], [226, 466]] },
  { crayon: WHITE, radius: 12, points: [[288, 466], [318, 464]] },
  { crayon: GREEN, radius: 11, points: [[222, 158], [226, 160]] },
  { crayon: GREEN, radius: 11, points: [[292, 158], [296, 160]] },
  { crayon: PINK, radius: 6, points: [[254, 196], [262, 196]] },
]);
