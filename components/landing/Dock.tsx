"use client";

import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useState } from "react";
import { Face } from "@/components/Face";
import styles from "./landing.module.css";

export function Dock() {
  const [shown, setShown] = useState(false);

  useGSAP(() => {
    ScrollTrigger.create({
      start: () => window.innerHeight * 0.9,
      endTrigger: "[data-ground=marker]",
      end: "top 85%",
      onToggle: ({ isActive }) => setShown(isActive),
    });
  });

  return (
    <div className={styles.dock} data-shown={shown}>
      <Link href="/draw">
        <Face />
        Draw your pet
      </Link>
    </div>
  );
}
