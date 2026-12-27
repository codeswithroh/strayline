"use client";

import { CheckIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { Face } from "@/components/Face";
import styles from "./landing.module.css";

const TARGET = 60;
const STEP = 5;
const COINS = TARGET / STEP;
const START = 4;

const SCRIBBLE = Array.from({ length: 10 }, (_, i) => `${i ? "L" : "M"}-60 ${i * 130 - 40} L1060 ${i * 130 + 10}`).join(" ");

export function Goal() {
  const section = useRef<HTMLElement>(null);
  const [given, setGiven] = useState(START);
  const met = given === COINS;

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

  useGSAP(
    () => {
      if (given <= START) return;
      gsap.from(`[data-coin="${given - 1}"]`, { y: -420, x: 60, rotate: 200, duration: 0.7, ease: "bounce.out" });
      gsap.fromTo("[data-jar]", { rotate: -1.5 }, { rotate: 0, duration: 0.8, ease: "elastic.out(1.4, 0.3)", delay: 0.25 });
      if (met) gsap.from("[data-met]", { scale: 0, rotate: -40, duration: 0.7, ease: "back.out(2.4)", delay: 0.5 });
    },
    { scope: section, dependencies: [given] },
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
            <button type="button" className={styles.cta} disabled={met} onClick={() => setGiven((count) => Math.min(COINS, count + 1))}>
              {met ? <>Goal met <CheckIcon weight="bold" size={20} /></> : `Drop in RM ${STEP}`}
            </button>
            {met && <button type="button" className={styles.again} onClick={() => setGiven(START)}>Empty the jar</button>}
          </div>
        </div>
        <div data-goal className={styles.jarWrap}>
          <div data-jar className={styles.jar}>
            <div className={styles.lid} />
            <div className={styles.glass}>
              {Array.from({ length: given }, (_, i) => (
                <i key={i} data-coin={i} style={{ "--column": i % 3, "--row": Math.floor(i / 3) } as React.CSSProperties}>
                  <Face />
                </i>
              ))}
            </div>
            <div className={styles.label} aria-live="polite">
              <strong>Vaccination</strong>
              <span>RM {given * STEP} of {TARGET}</span>
              <small>Example goal, no real money</small>
            </div>
            {met && <div data-met className={styles.stamp}><CheckIcon weight="bold" size={54} /></div>}
          </div>
        </div>
      </div>
    </section>
  );
}
