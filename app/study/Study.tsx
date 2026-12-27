"use client";

import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Sketchpad } from "@/components/Sketchpad";
import { encode, type Grid } from "@/lib/grid";
import { PETS_PER_VISIT, pickPhotos, STUDY_PHOTOS, type StudyEntry, type StudyPhoto } from "@/lib/study";
import styles from "./study.module.css";

type Stage = "intro" | "draw" | "done";

const wake = () => void fetch("/api/study").catch(() => undefined);

const send = (entry: StudyEntry) =>
  fetch("/api/study", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(entry) }).then(
    (response) => response.ok,
    () => false,
  );

export function Study() {
  const [stage, setStage] = useState<Stage>("intro");
  const [round, setRound] = useState<StudyPhoto[]>([]);
  const [index, setIndex] = useState(0);
  const [blank, setBlank] = useState(true);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const drawer = useRef("");
  const seen = useRef<string[]>([]);
  const grid = useRef<Grid | null>(null);
  const startedAt = useRef(0);

  useEffect(wake, []);

  const onChange = useCallback((next: Grid, empty: boolean) => {
    grid.current = next;
    setBlank(empty);
  }, []);

  const open = (at: number) => {
    setIndex(at);
    setBlank(true);
    grid.current = null;
    startedAt.current = Date.now();
    window.scrollTo({ top: 0 });
  };

  const begin = () => {
    drawer.current ||= crypto.randomUUID();
    const next = pickPhotos(PETS_PER_VISIT, seen.current);
    seen.current.push(...next.map((photo) => photo.id));
    setRound(next);
    setStage("draw");
    open(0);
  };

  const submit = async () => {
    if (!grid.current || sending) return;
    setSending(true);
    const saved = await send({
      drawer: drawer.current,
      photo: round[index].id,
      grid: encode(grid.current),
      seconds: Math.round((Date.now() - startedAt.current) / 1000),
      touch: matchMedia("(pointer: coarse)").matches,
    });
    setSending(false);
    setFailed(!saved);
    if (!saved) return;
    if (index + 1 < round.length) open(index + 1);
    else setStage("done");
  };

  if (stage === "intro")
    return (
      <main className={styles.card}>
        <h1>Draw three pets for us</h1>
        <p className={styles.lead}>You see a photo, you draw the pet. It takes about three minutes and bad drawings are welcome.</p>
        <button type="button" className={styles.go} onClick={begin}>
          Start drawing <ArrowRightIcon weight="bold" size={20} />
        </button>
        <p className={styles.fine}>
          No name or account. We save your drawings and how long they took, and we may publish them with our test results, so please don’t write
          anything personal in them.
        </p>
      </main>
    );

  if (stage === "done")
    return (
      <main className={styles.card}>
        <h1>Thank you, that’s all three</h1>
        <p className={styles.lead}>Your drawings are saved. They help us check whether a computer can tell which pet you drew.</p>
        {seen.current.length + PETS_PER_VISIT <= STUDY_PHOTOS.length && (
          <button type="button" className={styles.go} onClick={begin}>
            Draw three more <ArrowRightIcon weight="bold" size={20} />
          </button>
        )}
      </main>
    );

  const photo = round[index];
  return (
    <main className={styles.table}>
      <section className={styles.subject}>
        <header>
          <h1>Draw this {photo.species}</h1>
          <ol className={styles.steps} aria-label={`Pet ${index + 1} of ${round.length}`}>
            {round.map((item, i) => (
              <li key={item.id} data-state={i < index ? "done" : i === index ? "now" : "next"} />
            ))}
          </ol>
        </header>
        <figure>
          <img key={photo.id} src={`/study/${photo.id}.jpg`} width={photo.width} height={photo.height} alt={`Photo of the ${photo.species} to draw`} />
          <figcaption>
            Photo by <a href={photo.source} target="_blank" rel="noreferrer">{photo.author}</a>, CC BY 2.0, cropped
          </figcaption>
        </figure>
      </section>
      <section className={styles.easel}>
        <Sketchpad key={photo.id} onChange={onChange} />
        <button type="button" className={styles.go} disabled={blank || sending} onClick={submit}>
          {sending ? "Saving" : "I’m done"} <CheckIcon weight="bold" size={20} />
        </button>
        {failed && <p role="alert" className={styles.alert}>That didn’t save. Check your connection and press the button again.</p>}
      </section>
    </main>
  );
}
