"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import styles from "./landing.module.css";

type Shape = { d: string; width: number; height: number };

function trace(page: HTMLElement): Shape {
  const origin = page.getBoundingClientRect();
  const points = [...page.querySelectorAll<HTMLElement>("[data-thread]")].map((anchor) => {
    const box = anchor.getBoundingClientRect();
    return { x: box.left - origin.left, y: box.top - origin.top };
  });
  const [first, ...rest] = points;
  if (!first) return { d: "", width: 0, height: 0 };
  let previous = first;
  const curves = rest.map((next) => {
    const bend = (next.y - previous.y) * 0.5;
    const curve = `C${previous.x} ${previous.y + bend} ${next.x} ${next.y - bend} ${next.x} ${next.y}`;
    previous = next;
    return curve;
  });
  return { d: `M-20 ${first.y - 90}C${first.x * 0.6} ${first.y - 110} ${first.x} ${first.y - 60} ${first.x} ${first.y}${curves.join("")}`, width: page.offsetWidth, height: page.offsetHeight };
}

export function Thread() {
  const svg = useRef<SVGSVGElement>(null);
  const [shape, setShape] = useState<Shape>({ d: "", width: 0, height: 0 });

  useGSAP(() => {
    const measure = () => setShape(trace(svg.current!.parentElement!));
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(svg.current!.parentElement!);
    return () => watcher.disconnect();
  });

  useGSAP(
    () => {
      const path = svg.current?.querySelector("path");
      if (!path || !shape.d) return;
      const length = path.getTotalLength();
      gsap.set(path, { strokeDasharray: length });
      gsap.fromTo(
        path,
        { strokeDashoffset: length * 0.94 },
        { strokeDashoffset: 0, ease: "none", scrollTrigger: { start: 0, end: () => ScrollTrigger.maxScroll(window) * 0.72, scrub: 0.5 } },
      );
    },
    { dependencies: [shape.d], revertOnUpdate: true },
  );

  return (
    <svg ref={svg} className={styles.thread} width={shape.width} height={shape.height} aria-hidden>
      <path d={shape.d} fill="none" stroke="#18342f" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
