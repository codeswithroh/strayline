"use client";

import { ArrowRightIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { useRef } from "react";
import { Face } from "@/components/Face";
import { PhotoCard } from "@/components/PhotoCard";
import { Sketchpad } from "@/components/Sketchpad";
import { calm } from "@/lib/motion";
import type { useMatcher } from "@/lib/useMatcher";
import styles from "./landing.module.css";

type Props = ReturnType<typeof useMatcher> & { entered: boolean };

const TITLE = ["Draw your pet.", "Badly is fine."];

export function Hero({ status, sighting, see, entered }: Props) {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!entered || calm()) return;
      gsap.from("[data-letter]", { yPercent: 110, rotate: 14, duration: 0.8, ease: "back.out(1.6)", stagger: 0.022 });
      gsap.from("[data-rise]", { y: 26, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, delay: 0.35 });
      gsap.from("[data-sheet]", { y: 260, rotate: 16, duration: 1.1, ease: "power3.out", delay: 0.1 });
      gsap.from("[data-photo]", { x: 120, rotate: 34, opacity: 0, duration: 1, ease: "back.out(1.3)", delay: 0.6 });
    },
    { scope: section, dependencies: [entered] },
  );

  return (
    <section ref={section} className={styles.hero} data-ground="light">
      <div className={styles.pitch}>
        <h1 aria-label={TITLE.join(" ")}>
          {TITLE.map((text) => (
            <span key={text} className={styles.titleLine} aria-hidden>
              {[...text].map((letter, i) => (
                <span key={i} data-letter>{letter === " " ? "\u00a0" : letter}</span>
              ))}
            </span>
          ))}
        </h1>
        <p data-rise>We find the rescue animal your drawing looks like. You help pay for one thing it needs.</p>
        <Link data-rise href="/draw" className={styles.cta}>
          Start drawing <ArrowRightIcon weight="bold" size={20} />
        </Link>
      </div>
      <div className={styles.desk}>
        <div data-photo className={styles.heroPhoto}>
          <PhotoCard animal={sighting?.matches[0]?.animal} loading={status === "loading"}>
            <Face watching />
          </PhotoCard>
        </div>
        <div data-sheet className={styles.heroSheet}>
          <Sketchpad compact onChange={see} onStroke={see} />
          {!sighting && <span className={styles.nudge} aria-hidden>Go on, scribble here</span>}
        </div>
      </div>
      <span className={styles.anchor} style={{ left: "8%", bottom: "4%" }} data-thread />
    </section>
  );
}
