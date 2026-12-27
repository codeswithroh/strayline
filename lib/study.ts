import { z } from "zod";
import photos from "./study-photos.json" with { type: "json" };

export type StudyPhoto = (typeof photos)[number];

export const STUDY_PHOTOS: StudyPhoto[] = photos;
export const PETS_PER_VISIT = 3;

const known = new Set(photos.map((photo) => photo.id));

export const studyEntry = z.object({
  drawer: z.uuid(),
  photo: z.string().refine((id) => known.has(id)),
  grid: z.string().max(200_000),
  seconds: z.number().min(0).max(7200),
  touch: z.boolean(),
});

export type StudyEntry = z.infer<typeof studyEntry>;

export function pickPhotos(count: number, seen: string[] = []): StudyPhoto[] {
  const pool = STUDY_PHOTOS.filter((photo) => !seen.includes(photo.id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
