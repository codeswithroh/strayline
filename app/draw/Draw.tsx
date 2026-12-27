"use client";

import { type CSSProperties, useCallback } from "react";
import { Sketchpad } from "@/components/Sketchpad";
import { sharedColours } from "@/lib/gallery";
import type { Grid } from "@/lib/grid";
import { CRAYONS } from "@/lib/palette";
import { type Sighting, useMatcher } from "@/lib/useMatcher";
import styles from "./draw.module.css";

const GALLERY_URL = "/dev/gallery.json";
const FAN = 5;

const guess = (dog: number) => (dog > 0.8 ? "That’s a dog" : dog < 0.2 ? "That’s a cat" : dog > 0.5 ? "A dog, maybe" : "A cat, maybe");

function Fan({ reading, matches }: Sighting) {
  const top = matches.slice(0, FAN);
  return (
    <div className={styles.fan}>
      {top.map(({ animal }, place) => (
        <figure key={animal.id} className={styles.card} style={{ "--place": place } as CSSProperties} aria-hidden={place > 0}>
          <img src={animal.photo} alt={place === 0 ? `Closest ${animal.species} to your drawing` : ""} />
          {place === 0 && (
            <figcaption>
              {sharedColours(reading, animal).map((id) => (
                <span key={id} className={styles.dab}>
                  <i style={{ background: CRAYONS[id].hex }} />
                  {CRAYONS[id].name}
                </span>
              ))}
              <a href={animal.source} target="_blank" rel="noreferrer">{animal.credit}, CC BY 2.0</a>
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

export function Draw() {
  const { status, sighting, see } = useMatcher(GALLERY_URL);
  const onChange = useCallback((grid: Grid) => see(grid), [see]);
  return (
    <main className={styles.room}>
      <section className={styles.wall} aria-live="polite">
        <h1>{sighting ? guess(sighting.reading.dog) : "Draw your pet"}</h1>
        {status === "failed" && <p role="alert">The matcher didn’t load. Reload the page to try again.</p>}
        {sighting ? <Fan {...sighting} /> : <div className={styles.waiting} data-loading={status === "loading"}>{Array.from({ length: FAN }, (_, i) => <span key={i} style={{ "--place": i } as CSSProperties} />)}</div>}
      </section>
      <section className={styles.easel}>
        <Sketchpad onChange={onChange} onStroke={see} />
      </section>
    </main>
  );
}
