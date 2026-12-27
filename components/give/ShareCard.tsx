"use client";

import { DownloadSimpleIcon, PencilSimpleIcon, ShareFatIcon } from "@phosphor-icons/react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { shareCard } from "@/lib/shareCard";
import styles from "./give.module.css";

type Props = { drawing: RefObject<HTMLCanvasElement | null>; species: string; need: string; met: boolean; onAgain: () => void };
type Made = { url: string; file: File };

const FILE_NAME = "my-strayline-drawing.png";

export function ShareCard({ drawing, species, need, met, onAgain }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [failed, setFailed] = useState(false);
  const shareable = made && navigator.canShare?.({ files: [made.file] });

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    let url = "";
    let open = true;
    const font = getComputedStyle(heading.current!).fontFamily;
    shareCard({ drawing: drawing.current!, species, need, font }).then(
      (blob) => {
        if (!open) return;
        url = URL.createObjectURL(blob);
        setMade({ url, file: new File([blob], FILE_NAME, { type: blob.type }) });
      },
      () => open && setFailed(true),
    );
    return () => {
      open = false;
      URL.revokeObjectURL(url);
    };
  }, [drawing, species, need]);

  const share = () => made && navigator.share({ files: [made.file] }).catch(() => undefined);

  return (
    <div className={styles.thanks}>
      <h1 ref={heading} tabIndex={-1}>{met ? "You finished it." : "In the jar."}</h1>
      <div className={styles.card} data-loading={!made && !failed}>
        {made && <img src={made.url} alt={`Your drawing on a card that says: My drawing found a ${species} waiting for ${need}.`} />}
        {failed && <p role="alert">Your card didn’t draw. Keep drawing and try once more.</p>}
      </div>
      <div className={styles.acts}>
        {shareable && (
          <button type="button" className={styles.give} onClick={share}><ShareFatIcon size={20} weight="fill" /> Share your card</button>
        )}
        {made && (
          <a className={shareable ? styles.next : styles.give} href={made.url} download={FILE_NAME}><DownloadSimpleIcon size={20} weight="bold" /> Save it</a>
        )}
        <button type="button" className={styles.next} onClick={onAgain}><PencilSimpleIcon size={20} weight="bold" /> Draw another</button>
      </div>
    </div>
  );
}
