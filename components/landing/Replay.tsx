"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useRef } from "react";
import { PhotoCard } from "@/components/PhotoCard";
import { paint, SIZE } from "@/lib/grid";
import { replay, TUXEDO } from "@/lib/replay";
import { useMatcher } from "@/lib/useMatcher";
import { Crayon } from "./Crayon";
import styles from "./landing.module.css";

const DRAWN_BY = 0.82;
const FAN = 4;

export function Replay() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const crayon = useRef<HTMLDivElement>(null);
  const { sighting, see, status } = useMatcher();

  const show = useCallback(
    (progress: number) => {
      const context = canvas.current?.getContext("2d");
      if (!context) return;
      const { grid, tip } = replay(TUXEDO, progress / DRAWN_BY);
      const image = context.createImageData(SIZE, SIZE);
      paint(grid, image);
      context.putImageData(image, 0, 0);
      see(grid);
      const held = tip && progress < DRAWN_BY;
      gsap.set(crayon.current, { left: `${((tip?.x ?? 0) / SIZE) * 100}%`, top: `${((tip?.y ?? 0) / SIZE) * 100}%`, opacity: held ? 1 : 0 });
    },
    [see],
  );

  useGSAP(
    () => {
      show(0);
      let shown = -1;
      ScrollTrigger.create({
        trigger: section.current,
        start: "top 60%",
        end: "bottom bottom",
        onUpdate: ({ progress }) => {
          const step = Math.round(progress * 160) / 160;
          if (step !== shown) show((shown = step));
        },
      });
      gsap.from("[data-word]", {
        opacity: 0.12,
        y: 14,
        stagger: 0.1,
        scrollTrigger: { trigger: section.current, start: "top 55%", end: "top -40%", scrub: 0.4 },
      });
    },
    { scope: section, dependencies: [show] },
  );

  return (
    <section ref={section} className={styles.replay} data-ground="paper">
      <div className={styles.stage}>
        <h2>
          {"It changes its mind with every line you draw.".split(" ").map((word, i) => (
            <span key={i} data-word>{word} </span>
          ))}
        </h2>
        <div className={styles.bench}>
          <div className={styles.replaySheet}>
            <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label="A black and white cat being drawn in crayon as you scroll" />
            <div ref={crayon} className={styles.pencil}>
              <Crayon />
            </div>
          </div>
          <div className={styles.replayFan} data-loading={status === "loading"}>
            {(sighting?.matches.slice(0, FAN) ?? Array.from({ length: FAN }, () => undefined)).map((match, i) => (
              <div key={match?.animal.id ?? i} style={{ "--place": i } as React.CSSProperties}>
                <PhotoCard animal={match?.animal} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
