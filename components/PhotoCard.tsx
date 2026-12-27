import type { ReactNode } from "react";
import type { Animal } from "@/lib/gallery";
import styles from "./PhotoCard.module.css";

type Props = { animal?: Animal; className?: string; loading?: boolean; children?: ReactNode };

export function PhotoCard({ animal, className = "", loading, children }: Props) {
  return (
    <figure className={`${styles.card} ${className}`} data-loading={loading}>
      {!animal && children && <div className={styles.empty}>{children}</div>}
      {animal && (
        <>
          <img key={animal.id} src={animal.photo} alt={`Photo of a ${animal.species}`} draggable={false} />
          <figcaption>
            <a href={animal.source} target="_blank" rel="noreferrer">{animal.credit}, CC BY 2.0</a>
          </figcaption>
        </>
      )}
    </figure>
  );
}
