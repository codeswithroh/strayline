import type { Animal } from "@/lib/gallery";

export function Credit({ animal: { credit, source } }: { animal: Animal }) {
  return source ? <a href={source} target="_blank" rel="noreferrer">{credit}</a> : <span>{credit}</span>;
}
