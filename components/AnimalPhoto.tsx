import type { Animal } from "@/lib/gallery";
import styles from "./AnimalPhoto.module.css";

type Props = { animal: Animal; alt?: string };

export function AnimalPhoto({ animal, alt = animal.name ? `${animal.name}, a ${animal.species}` : `Photo of a ${animal.species}` }: Props) {
  return (
    <img
      key={animal.id}
      className={styles.photo}
      src={animal.photo}
      alt={alt}
      draggable={false}
      onContextMenu={(event) => event.preventDefault()}
    />
  );
}
