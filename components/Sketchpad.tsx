"use client";

import { ArrowUUpLeftIcon, EraserIcon, PaintBucketIcon, TrashIcon } from "@phosphor-icons/react";
import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { blankGrid, flood, type Grid, isBlank, line, paint, type Point, SIZE } from "@/lib/grid";
import { CRAYONS, PAPER } from "@/lib/palette";
import styles from "./Sketchpad.module.css";

const NIBS = [
  { name: "Thin line", radius: 4, dot: 6 },
  { name: "Medium line", radius: 9, dot: 12 },
  { name: "Thick line", radius: 20, dot: 21 },
];
const ERASER_RADIUS = 22;
const UNDO_STEPS = 40;
const ICON = 22;
const FUR_CRAYONS = CRAYONS.filter((crayon) => crayon.fur);

type Mode = "draw" | "fill" | "erase";
type Props = { onChange?: (grid: Grid, blank: boolean) => void; onStroke?: (grid: Grid) => void; compact?: boolean };
type ToolProps = { label: string; pressed?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode };

function Tool({ label, pressed, disabled, onClick, children }: ToolProps) {
  return (
    <button type="button" className={styles.tool} aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

function CrayonShape({ hex }: { hex: string }) {
  return (
    <svg viewBox="0 0 30 58" preserveAspectRatio="xMidYMin slice" aria-hidden>
      <path d="M11 4q4-5 8 0l4 13H7z" fill={hex} stroke="#18342f" strokeOpacity=".25" />
      <path d="M4 17h22v44H4z" fill={hex} stroke="#18342f" strokeOpacity=".25" />
      <path d="M4 25h22M4 30h22" stroke="#18342f" strokeOpacity=".35" strokeWidth="2" />
    </svg>
  );
}

export function Sketchpad({ onChange, onStroke, compact }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<Grid>(blankGrid());
  const image = useRef<ImageData | null>(null);
  const history = useRef<Grid[]>([]);
  const last = useRef<Point | null>(null);
  const frame = useRef(0);
  const [mode, setMode] = useState<Mode>("draw");
  const [color, setColor] = useState(0);
  const [nib, setNib] = useState(1);
  const [undoable, setUndoable] = useState(false);

  const render = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const context = canvas.current?.getContext("2d");
      if (!context) return;
      image.current ??= context.createImageData(SIZE, SIZE);
      paint(grid.current, image.current);
      context.putImageData(image.current, 0, 0);
    });
  }, []);

  useEffect(() => {
    render();
    return () => cancelAnimationFrame(frame.current);
  }, [render]);

  const settle = useCallback(() => {
    setUndoable(history.current.length > 0);
    onChange?.(grid.current, isBlank(grid.current));
    render();
  }, [onChange, render]);

  const remember = () => {
    history.current.push(grid.current.slice());
    if (history.current.length > UNDO_STEPS) history.current.shift();
  };

  const undo = () => {
    const previous = history.current.pop();
    if (previous) grid.current = previous;
    settle();
  };

  const clear = () => {
    remember();
    grid.current = blankGrid();
    settle();
  };

  const locate = (event: { clientX: number; clientY: number }): Point => {
    const box = canvas.current!.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * SIZE, y: ((event.clientY - box.top) / box.height) * SIZE };
  };

  const mark = (from: Point, to: Point) =>
    mode === "erase"
      ? line(grid.current, from, to, ERASER_RADIUS, PAPER)
      : line(grid.current, from, to, NIBS[nib].radius, color);

  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const point = locate(event);
    remember();
    if (mode === "fill") {
      flood(grid.current, point, color);
      settle();
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    last.current = point;
    mark(point, point);
    render();
  };

  const follow = (samples: { clientX: number; clientY: number }[]) => {
    for (const sample of samples) {
      const point = locate(sample);
      mark(last.current ?? point, point);
      last.current = point;
    }
  };

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current || !event.isPrimary) return;
    follow([...(event.nativeEvent.getCoalescedEvents?.() ?? []), event]);
    onStroke?.(grid.current);
    render();
  };

  const stop = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current || !event.isPrimary) return;
    if (event.type === "pointerup") follow([event]);
    last.current = null;
    settle();
  };

  const pickColor = (id: number) => {
    setColor(id);
    if (mode === "erase") setMode("draw");
  };

  return (
    <div className={styles.pad}>
      <div className={styles.sheet}>
        <canvas
          ref={canvas}
          width={SIZE}
          height={SIZE}
          className={styles.canvas}
          aria-label="Drawing paper"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
        />
      </div>
      <div className={styles.crayons} role="group" aria-label="Crayons">
        {(compact ? FUR_CRAYONS : CRAYONS).map(({ id, name, hex }) => (
          <button key={id} type="button" className={styles.crayon} aria-label={name} title={name} aria-pressed={mode !== "erase" && color === id} onClick={() => pickColor(id)}>
            <CrayonShape hex={hex} />
          </button>
        ))}
      </div>
      <div className={styles.tools}>
        {NIBS.map(({ name, dot }, i) => (
          <Tool key={name} label={name} pressed={mode === "draw" && nib === i} onClick={() => { setNib(i); setMode("draw"); }}>
            <span className={styles.nib} style={{ width: dot, height: dot }} />
          </Tool>
        ))}
        <Tool label="Fill an area" pressed={mode === "fill"} onClick={() => setMode("fill")}>
          <PaintBucketIcon size={ICON} weight="fill" />
        </Tool>
        <Tool label="Eraser" pressed={mode === "erase"} onClick={() => setMode("erase")}>
          <EraserIcon size={ICON} weight="fill" />
        </Tool>
        <span className={styles.gap} />
        <Tool label="Undo" disabled={!undoable} onClick={undo}>
          <ArrowUUpLeftIcon size={ICON} weight="bold" />
        </Tool>
        <Tool label="Start over" disabled={!undoable} onClick={clear}>
          <TrashIcon size={ICON} weight="bold" />
        </Tool>
      </div>
    </div>
  );
}
