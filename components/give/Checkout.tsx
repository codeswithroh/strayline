"use client";

import { BankIcon, CreditCardIcon, DeviceMobileIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import styles from "./give.module.css";

type Props = { open: boolean; amount: number; purpose: string; onClose: () => void; onPaid: () => void };

const METHODS = [
  { name: "Online banking", Icon: BankIcon },
  { name: "E-wallet", Icon: DeviceMobileIcon },
  { name: "Card", Icon: CreditCardIcon },
];
const PRETEND_WAIT = 900;

export function Checkout({ open, amount, purpose, onClose, onPaid }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [method, setMethod] = useState(METHODS[0].name);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => {
      setBusy(false);
      onPaid();
    }, PRETEND_WAIT);
    return () => clearTimeout(timer);
  }, [busy, onPaid]);

  return (
    <dialog ref={dialog} className={styles.checkout} onCancel={(event) => busy && event.preventDefault()} onClose={onClose} aria-labelledby="checkout-title">
      <button type="button" className={styles.close} aria-label="Close" title="Close" disabled={busy} onClick={onClose}>
        <XIcon size={20} weight="bold" />
      </button>
      <h2 id="checkout-title">RM {amount} for {purpose.toLowerCase()}</h2>
      <p>This is a practice checkout. No money moves and we ask for no details.</p>
      <div className={styles.methods} role="group" aria-label="Way to pay">
        {METHODS.map(({ name, Icon }) => (
          <button key={name} type="button" aria-pressed={name === method} disabled={busy} onClick={() => setMethod(name)}>
            <Icon size={30} weight="duotone" />
            {name}
          </button>
        ))}
      </div>
      <button type="button" className={styles.give} data-busy={busy} disabled={busy} onClick={() => setBusy(true)}>
        {busy ? "Pretending to pay" : `Pretend to pay RM ${amount}`}
      </button>
    </dialog>
  );
}
