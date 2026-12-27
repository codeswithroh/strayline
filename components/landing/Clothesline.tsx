"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type PointerEvent, useRef } from "react";
import doodles from "@/lib/doodles.json";
import { calm } from "@/lib/motion";
import styles from "./landing.module.css";

const PAPERS = ["#fffdf6", "#bcd8e4", "#ffd9a8", "#f6b8c4", "#cfe3c4"];
const SAG = 70;
const PAD = 14;

const sag = (i: number) => {
  const t = (i + 0.5) / doodles.length;
  return Math.sin(t * Math.PI) * SAG;
};

export function Clothesline() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-peg]");
      const sway = cards.map((card) => gsap.quickTo(card, "rotation", { duration: 1.4, ease: "elastic.out(1.1, 0.28)" }));
      gsap.fromTo(
        "[data-line-row]",
        { x: () => window.innerWidth * 0.35 },
        {
          x: () => -(section.current!.querySelector<HTMLElement>("[data-line-row]")!.scrollWidth - window.innerWidth * 0.8),
          ease: "none",
          scrollTrigger: { trigger: section.current, start: "top bottom", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
        },
      );
      if (calm()) return;
      ScrollTrigger.create({
        trigger: section.current,
        onUpdate: (self) => {
          const wind = gsap.utils.clamp(-16, 16, self.getVelocity() / 110);
          sway.forEach((turn, i) => turn(wind * (0.7 + (i % 3) * 0.25)));
        },
      });
      const settle = () => sway.forEach((turn, i) => turn(i % 2 ? 1.5 : -1.5));
      ScrollTrigger.addEventListener("scrollEnd", settle);
      return () => ScrollTrigger.removeEventListener("scrollEnd", settle);
    },
    { scope: section },
  );

  const flick = ({ currentTarget, movementX }: PointerEvent<HTMLElement>) => {
    gsap.to(currentTarget, { rotation: gsap.utils.clamp(-22, 22, movementX * 2.4), duration: 0.18, overwrite: "auto" });
    gsap.to(currentTarget, { rotation: 0, duration: 1.8, ease: "elastic.out(1.2, 0.22)", delay: 0.18 });
  };

  return (
    <section ref={section} className={styles.clothesline} data-ground="light">
      <span className={styles.anchor} style={{ left: "88%", top: "6%" }} data-thread />
      <h2>You draw better than you think. Or exactly this well.</h2>
      <div className={styles.row} data-line-row>
        <svg className={styles.rope} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
          <path d={`M0 4Q500 ${SAG * 2} 1000 4`} fill="none" stroke="#18342f" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
        {doodles.map(({ width, height, path }, i) => (
          <figure key={i} data-peg style={{ marginTop: sag(i), background: PAPERS[i % PAPERS.length] }} onPointerEnter={flick}>
            <svg viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${height + PAD * 2}`} aria-hidden>
              <path d={path} fill="none" stroke="#18342f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </figure>
        ))}
      </div>
      <p>
        Real drawings by strangers, from <a href="https://github.com/googlecreativelab/quickdraw-dataset">Google’s Quick, Draw!</a> (CC BY 4.0). One man in
        England draws people’s pets this badly on purpose. It has raised{" "}
        <a href="https://www.bbc.com/news/articles/c93elee2e41o">more than £500,000 for charity</a>.
      </p>
      <span className={styles.anchor} style={{ left: "12%", bottom: "2%" }} data-thread />
    </section>
  );
}
