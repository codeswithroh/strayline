import type { ReactNode } from "react";
import type { Animal } from "@/lib/gallery";
import { AnimalPhoto } from "./AnimalPhoto";
import { Credit } from "./Credit";
import styles from "./PhotoCard.module.css";

type Props = { animal?: Animal; className?: string; loading?: boolean; children?: ReactNode };

export function PhotoCard({ animal, className = "", loading, children }: Props) {
  return (
    <figure className={`${styles.card} ${className}`} data-loading={loading}>
      {!animal && children && <div className={styles.empty}>{children}</div>}
      {animal && (
        <>
          <AnimalPhoto key={animal.id} animal={animal} />
          <figcaption>
            <Credit animal={animal} />
          </figcaption>
        </>
      )}
    </figure>
  );
}
