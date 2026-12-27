"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Animal, type Match, rank } from "./gallery";
import type { Grid } from "./grid";
import { type Model, read, readModel, type Reading, shrink } from "./model";

type Ready = { model: Model; animals: Animal[] };
export const GALLERY_URL = process.env.NEXT_PUBLIC_GALLERY_URL ?? "/gallery.json";

export type Sighting = { reading: Reading; matches: Match[] };

const need = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
};

const loads = new Map<string, Promise<Ready>>();

async function fetchAll(galleryUrl: string): Promise<Ready> {
  const [spec, weights, animals] = await Promise.all([
    need("/model/sketch.json").then((r) => r.json()),
    need("/model/sketch.bin").then((r) => r.arrayBuffer()),
    need(galleryUrl).then((r) => r.json()),
  ]);
  return { model: readModel(spec, weights), animals };
}

function load(galleryUrl: string) {
  const known = loads.get(galleryUrl);
  if (known) return known;
  const loading = fetchAll(galleryUrl);
  loads.set(galleryUrl, loading);
  loading.catch(() => loads.delete(galleryUrl));
  return loading;
}

export function useMatcher(galleryUrl = GALLERY_URL) {
  const [species, setSpecies] = useState<Animal["species"]>();
  const ready = useRef<Ready | null>(null);
  const latest = useRef<Grid | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [sighting, setSighting] = useState<Sighting | null>(null);

  const look = useCallback(() => {
    timer.current = undefined;
    if (!ready.current || !latest.current) return;
    const small = shrink(latest.current);
    if (!small) return setSighting(null);
    const reading = read(ready.current.model, small);
    setSighting({ reading, matches: rank(reading, ready.current.animals, species) });
  }, [species]);

  const see = useCallback(
    (grid: Grid) => {
      latest.current = grid;
      timer.current ??= setTimeout(look, 90);
    },
    [look],
  );

  useEffect(look, [look, status]);

  useEffect(() => {
    let open = true;
    load(galleryUrl).then(
      (loaded) => {
        if (!open) return;
        ready.current = loaded;
        setStatus("ready");
      },
      () => open && setStatus("failed"),
    );
    return () => {
      open = false;
      clearTimeout(timer.current);
    };
  }, [galleryUrl]);

  return { status, sighting, see, species, setSpecies };
}
