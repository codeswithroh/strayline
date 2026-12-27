"use client";

import { useEffect, useRef } from "react";
import { FACE_LINE, FACE_NOSE } from "@/lib/face";

const EYES = [49, 74];
const REACH = 2.6;

type Props = { className?: string; watching?: boolean; label?: string };

export function Face({ className, watching, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!watching) return;
    const follow = ({ clientX, clientY }: PointerEvent) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box?.width) return;
      const angle = Math.atan2(clientY - (box.top + box.height * 0.54), clientX - (box.left + box.width * 0.48));
      svg.current!.style.setProperty("--look-x", `${Math.cos(angle) * REACH}px`);
      svg.current!.style.setProperty("--look-y", `${Math.sin(angle) * REACH}px`);
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [watching]);

  return (
    <svg ref={svg} viewBox="0 0 128 96" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path data-face-line d={FACE_LINE} fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <g data-face-eyes fill="currentColor" style={{ transform: "translate(var(--look-x, 0), var(--look-y, 0))", transition: "transform 0.18s ease-out" }}>
        {EYES.map((x) => (
          <circle key={x} cx={x} cy="52" r="4.7" />
        ))}
      </g>
      <path data-face-nose d={FACE_NOSE} fill="#ff5b3a" stroke="#ff5b3a" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
