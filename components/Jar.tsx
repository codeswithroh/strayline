"use client";

import { CheckIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { type CSSProperties, useRef } from "react";
import { STEP } from "@/lib/goals";
import { calm } from "@/lib/motion";
import { Face } from "./Face";
import styles from "./Jar.module.css";

type Props = { name: string; target: number; raised: number; note?: string };

const FULL = 12;
const coinsFor = (raised: number, target: number) => Math.min(raised / STEP, Math.ceil((raised / target) * FULL));

export function Jar({ name, target, raised, note = "Example goal, no real money" }: Props) {
  const jar = useRef<HTMLDivElement>(null);
  const shown = useRef(raised);
  const coins = coinsFor(raised, target);
  const met = raised >= target;

  useGSAP(
    () => {
      const before = coinsFor(shown.current, target);
      const added = raised > shown.current;
      shown.current = raised;
      if (!added || calm()) return;
      const fresh = gsap.utils.toArray<HTMLElement>("[data-coin]", jar.current).slice(before);
      if (fresh.length) gsap.from(fresh, { y: -420, x: 60, rotate: 200, duration: 0.7, ease: "bounce.out", stagger: 0.12 });
      gsap.fromTo(jar.current, { rotate: -1.5 }, { rotate: 0, duration: 0.8, ease: "elastic.out(1.4, 0.3)", delay: 0.25 });
      if (met) gsap.from("[data-met]", { scale: 0, rotate: -40, duration: 0.7, ease: "back.out(2.4)", delay: 0.5 + fresh.length * 0.12 });
    },
    { scope: jar, dependencies: [raised, met] },
  );

  return (
    <div className={styles.wrap}>
      <div ref={jar} className={styles.jar}>
        <div className={styles.lid} />
        <div className={styles.glass}>
          {Array.from({ length: coins }, (_, i) => (
            <i key={i} data-coin style={{ "--column": i % 3, "--row": Math.floor(i / 3) } as CSSProperties}>
              <Face />
            </i>
          ))}
        </div>
        <div className={styles.label} aria-live="polite">
          <strong>{name}</strong>
          <span>RM {raised} of {target}</span>
          <small>{note}</small>
        </div>
        {met && <div data-met className={styles.stamp}><CheckIcon weight="bold" size={54} /></div>}
      </div>
    </div>
  );
}
