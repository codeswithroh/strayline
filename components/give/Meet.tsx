"use client";

import { ArrowLeftIcon, ShuffleIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { Jar } from "@/components/Jar";
import { PhotoCard } from "@/components/PhotoCard";
import { drawGrid } from "@/lib/canvas";
import { sharedColours } from "@/lib/gallery";
import { amounts, goalFor, PRICES } from "@/lib/goals";
import { type Grid, SIZE } from "@/lib/grid";
import { calm } from "@/lib/motion";
import { CRAYONS } from "@/lib/palette";
import type { Sighting } from "@/lib/useMatcher";
import { Checkout } from "./Checkout";
import styles from "./give.module.css";
import { ShareCard } from "./ShareCard";

type Props = Sighting & { grid: Grid; onBack: () => void };

const CHOICES = 5;

export function Meet({ reading, matches, grid, onBack }: Props) {
  const room = useRef<HTMLElement>(null);
  const drawing = useRef<HTMLCanvasElement>(null);
  const [place, setPlace] = useState(0);
  const [amount, setAmount] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  const [given, setGiven] = useState(0);
  const { animal } = matches[place];
  const goal = goalFor(animal);
  const options = amounts(goal);
  const picked = amount ?? options[Math.min(1, options.length - 1)];
  const met = goal.raised + given >= goal.target;
  const colours = sharedColours(reading, animal);

  useEffect(() => drawGrid(drawing.current, grid), [grid]);

  useGSAP(
    () => {
      if (calm()) return;
      gsap
        .timeline({ defaults: { ease: "back.out(1.3)", duration: 0.8 } })
        .from("[data-drawing]", { x: 180, rotate: 10, scale: 1.15, ease: "power3.out" })
        .from("[data-photo]", { rotateY: 170, x: -60, transformPerspective: 1100 }, 0.12)
        .from("[data-late]", { y: 30, opacity: 0, stagger: 0.07, duration: 0.5, ease: "power3.out" }, 0.4);
    },
    { scope: room },
  );

  const next = () => {
    setPlace((place + 1) % Math.min(CHOICES, matches.length));
    setAmount(null);
  };

  const paid = () => {
    setPaying(false);
    setGiven(picked);
    room.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  };

  return (
    <main ref={room} className={styles.room} data-given={given > 0}>
      <button type="button" className={styles.back} onClick={onBack}>
        <ArrowLeftIcon size={20} weight="bold" /> Keep drawing
      </button>
      <section className={styles.pair}>
        <figure data-drawing className={styles.drawing}>
          <canvas ref={drawing} width={SIZE} height={SIZE} role="img" aria-label="Your drawing" />
        </figure>
        <div data-photo className={styles.photo}>
          <PhotoCard animal={animal} />
        </div>
      </section>
      <section className={styles.side}>
        {given ? (
          <ShareCard drawing={drawing} species={animal.species} need={goal.need} met={met} onAgain={onBack} />
        ) : (
          <>
            <h1 data-late>Your drawing found {animal.name ?? `this ${animal.species}`}.</h1>
            {colours.length > 0 && (
              <ul data-late className={styles.shared} aria-label="Colours you share">
                {colours.map((id) => (
                  <li key={id}><i style={{ background: CRAYONS[id].hex }} />{CRAYONS[id].name}</li>
                ))}
              </ul>
            )}
            {animal.waited && <p data-late className={styles.wait}>Listed for over 100 days, and still no home.</p>}
            <div data-late className={styles.amounts} role="group" aria-label="Amount to give">
              {options.map((option) => (
                <button key={option} type="button" aria-pressed={option === picked} onClick={() => setAmount(option)}>
                  RM {option}
                  {option === goal.target - goal.raised && <small>finishes it</small>}
                </button>
              ))}
            </div>
            <div data-late className={styles.acts}>
              <button type="button" className={styles.give} onClick={() => setPaying(true)}>Give RM {picked}</button>
              <button type="button" className={styles.next} onClick={next} title="See the next closest animal">
                <ShuffleIcon size={20} weight="bold" /> Not quite them
              </button>
            </div>
          </>
        )}
      </section>
      <section data-late className={styles.jar}>
        <Jar key={animal.id} name={goal.name} target={goal.target} raised={goal.raised + given} note="Practice money" />
        <a className={styles.price} href={PRICES} target="_blank" rel="noreferrer">What a private clinic charges in Malaysia</a>
      </section>
      <Checkout open={paying} amount={picked} purpose={goal.name} onClose={() => setPaying(false)} onPaid={paid} />
    </main>
  );
}
