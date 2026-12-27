"use client";

import { CheckIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { Jar } from "@/components/Jar";
import { STEP } from "@/lib/goals";
import styles from "./landing.module.css";

const TARGET = 60;
const START = 20;

const SCRIBBLE = Array.from({ length: 10 }, (_, i) => `${i ? "L" : "M"}-60 ${i * 130 - 40} L1060 ${i * 130 + 10}`).join(" ");

export function Goal() {
  const section = useRef<HTMLElement>(null);
  const [given, setGiven] = useState(START);
  const met = given === TARGET;

  useGSAP(
    () => {
      const wipe = section.current!.querySelector<SVGPathElement>("[data-wipe]")!;
      const length = wipe.getTotalLength();
      gsap.set(wipe, { strokeDasharray: length, strokeDashoffset: length });
      gsap
        .timeline({ scrollTrigger: { trigger: section.current, start: "top 92%", end: "top -35%", scrub: 0.5 } })
        .to(wipe, { strokeDashoffset: 0, ease: "none", duration: 1 })
        .from("[data-goal]", { y: 90, opacity: 0, rotate: -3, stagger: 0.08, duration: 0.35, ease: "power2.out" }, 0.62);
    },
    { scope: section },
  );

  return (
    <section ref={section} className={styles.goal} data-ground="marker">
      <div className={styles.goalStage}>
        <svg className={styles.wipe} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden>
          <path data-wipe d={SCRIBBLE} fill="none" stroke="#ff5b3a" strokeWidth="190" strokeLinejoin="round" />
        </svg>
        <div className={styles.goalCopy}>
          <h2 data-goal>One animal. One small goal. You see it finish.</h2>
          <p data-goal>Each animal asks for a single thing, small enough that a few people can pay for all of it.</p>
          <div data-goal className={styles.goalAct}>
            <button type="button" className={styles.cta} disabled={met} onClick={() => setGiven((total) => Math.min(TARGET, total + STEP))}>
              {met ? <>Goal met <CheckIcon weight="bold" size={20} /></> : `Drop in RM ${STEP}`}
            </button>
            {met && <button type="button" className={styles.again} onClick={() => setGiven(START)}>Empty the jar</button>}
          </div>
        </div>
        <div data-goal className={styles.jarWrap}>
          <Jar name="Vaccination" target={TARGET} raised={given} />
        </div>
      </div>
    </section>
  );
}
