"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { Face } from "@/components/Face";
import styles from "./landing.module.css";

type Props = { ready: boolean; onOpen: () => void };

export function Intro({ ready, onOpen }: Props) {
  const curtain = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const line = curtain.current!.querySelector<SVGPathElement>("[data-face-line]")!;
      const length = line.getTotalLength();
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
      gsap.set("[data-face-nose]", { scale: 0, transformOrigin: "50% 50%" });
      gsap.fromTo("[data-face-eyes]", { scaleY: 0, transformOrigin: "50% 54%" }, { scaleY: 1, duration: 0.35, ease: "back.out(3)", delay: 0.1 });
      gsap.to(line, { strokeDashoffset: length * 0.35, duration: 0.9, ease: "power2.out" });
    },
    { scope: curtain },
  );

  useGSAP(
    () => {
      if (!ready) return;
      const line = curtain.current!.querySelector<SVGPathElement>("[data-face-line]")!;
      gsap
        .timeline({ delay: 0.35, onComplete: () => gsap.set(curtain.current, { display: "none" }) })
        .to(line, { strokeDashoffset: 0, duration: 0.75, ease: "power2.inOut", overwrite: true })
        .to("[data-face-nose]", { scale: 1, duration: 0.3, ease: "back.out(4)" }, "-=0.1")
        .to("[data-face-eyes]", { scaleY: 0.1, duration: 0.08, yoyo: true, repeat: 1 }, "+=0.05")
        .call(onOpen)
        .to(curtain.current, { clipPath: "ellipse(140% 0% at 50% 0%)", duration: 0.85, ease: "power3.inOut" }, "+=0.05");
    },
    { scope: curtain, dependencies: [ready] },
  );

  return (
    <div ref={curtain} className={styles.curtain} aria-hidden>
      <Face />
    </div>
  );
}
