"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Face } from "@/components/Face";
import { calm } from "@/lib/motion";
import { useAtMost } from "@/lib/useAtMost";
import { useMatcher } from "@/lib/useMatcher";
import { Clothesline } from "./Clothesline";
import { Dock } from "./Dock";
import { Finale } from "./Finale";
import { Goal } from "./Goal";
import { Hero } from "./Hero";
import { Intro } from "./Intro";
import styles from "./landing.module.css";
import { Replay } from "./Replay";
import { Thread } from "./Thread";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const LONGEST_INTRO = 1200;

export function Landing() {
  const hero = useMatcher();
  const opening = useAtMost(hero.status !== "loading", LONGEST_INTRO);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (calm()) return;
    const lenis = new Lenis({ lerp: 0.1 });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div className={styles.page}>
      <Intro ready={opening} onOpen={() => setEntered(true)} />
      <header className={styles.nav}>
        <Link href="/" className={styles.logo} aria-label="Strayline home">
          <Face />
          <span>Strayline</span>
        </Link>
        <Link href="/draw" className={styles.navLink}>Draw your pet</Link>
      </header>
      <Thread />
      <main>
        <Hero {...hero} entered={entered} />
        <Replay />
        <Clothesline />
        <Goal />
        <Finale />
      </main>
      <Dock />
    </div>
  );
}
