"use client";

import { ArrowRightIcon } from "@phosphor-icons/react";
import { type CSSProperties, useRef, useState } from "react";
import { AnimalPhoto } from "@/components/AnimalPhoto";
import { Credit } from "@/components/Credit";
import { Meet } from "@/components/give/Meet";
import { Sketchpad } from "@/components/Sketchpad";
import { type Animal, sharedColours } from "@/lib/gallery";
import type { Grid } from "@/lib/grid";
import { CRAYONS } from "@/lib/palette";
import { type Sighting, useMatcher } from "@/lib/useMatcher";
import styles from "./draw.module.css";

const FAN = 5;
const KINDS: Animal["species"][] = ["cat", "dog"];

const guess = (dog: number) => (dog > 0.8 ? "That’s a dog" : dog < 0.2 ? "That’s a cat" : dog > 0.5 ? "A dog, maybe" : "A cat, maybe");

function Fan({ reading, matches }: Sighting) {
  const top = matches.slice(0, FAN);
  return (
    <div className={styles.fan}>
      {top.map(({ animal }, place) => (
        <figure key={animal.id} className={styles.card} style={{ "--place": place } as CSSProperties} aria-hidden={place > 0}>
          <AnimalPhoto animal={animal} alt={place === 0 ? `Closest ${animal.species} to your drawing` : ""} />
          {place === 0 && (
            <figcaption>
              {sharedColours(reading, animal).map((id) => (
                <span key={id} className={styles.dab}>
                  <i style={{ background: CRAYONS[id].hex }} />
                  {CRAYONS[id].name}
                </span>
              ))}
              <Credit animal={animal} />
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

type Chosen = Sighting & { grid: Grid };

export function Draw() {
  const { status, sighting, see, species, setSpecies } = useMatcher();
  const grid = useRef<Grid | null>(null);
  const [chosen, setChosen] = useState<Chosen | null>(null);

  const watch = (next: Grid) => {
    grid.current = next;
    see(next);
  };

  const meet = () => {
    if (!sighting || !grid.current) return;
    setChosen({ ...sighting, grid: grid.current.slice() });
    window.scrollTo(0, 0);
  };

  return (
    <>
      <main className={styles.room} hidden={Boolean(chosen)}>
        <section className={styles.wall}>
          <div className={styles.head}>
            <h1 aria-live="polite">{!sighting ? "Draw your pet" : species ? `A ${species}` : guess(sighting.reading.dog)}</h1>
            <div className={styles.kinds} role="group" aria-label="Correct the guess" data-shown={Boolean(sighting)}>
              {KINDS.map((kind) => (
                <button key={kind} type="button" aria-pressed={species === kind} title={`Only show ${kind}s`} onClick={() => setSpecies(species === kind ? undefined : kind)}>
                  {kind}
                </button>
              ))}
            </div>
            <button type="button" className={styles.meet} disabled={!sighting} onClick={meet}>
              Meet them <ArrowRightIcon size={20} weight="bold" />
            </button>
          </div>
          {status === "failed" && <p role="alert">The matcher didn’t load. Reload the page to try again.</p>}
          {sighting ? (
            <Fan {...sighting} />
          ) : (
            <div className={styles.waiting} data-loading={status === "loading"}>
              {Array.from({ length: FAN }, (_, i) => (
                <span key={i} style={{ "--place": i } as CSSProperties} />
              ))}
            </div>
          )}
        </section>
        <section className={styles.easel}>
          <Sketchpad onChange={watch} onStroke={watch} />
        </section>
      </main>
      {chosen && <Meet {...chosen} onBack={() => setChosen(null)} />}
    </>
  );
}
