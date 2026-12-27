"use client";

import { ArrowRightIcon } from "@phosphor-icons/react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { useRef } from "react";
import { Face } from "@/components/Face";
import styles from "./landing.module.css";

export function Finale() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const line = section.current!.querySelector<SVGPathElement>("[data-face-line]")!;
      const length = line.getTotalLength();
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
      gsap
        .timeline({ scrollTrigger: { trigger: section.current, start: "top 65%", end: "bottom bottom", scrub: 0.5 } })
        .to(line, { strokeDashoffset: 0, duration: 1, ease: "none" })
        .from("[data-face-eyes]", { opacity: 0, duration: 0.08 }, 0.72)
        .from("[data-face-nose]", { opacity: 0, duration: 0.08 }, 0.82);
    },
    { scope: section },
  );

  return (
    <section ref={section} className={styles.finale} data-ground="ink">
      <h2>Somebody is waiting to look like your drawing.</h2>
      <Link href="/draw" className={styles.cta}>
        Draw your pet <ArrowRightIcon weight="bold" size={20} />
      </Link>
      <div className={styles.giant}>
        <Face watching />
      </div>
      <footer>
        <p>
          A prototype for the PetFinder.my AI Fur Good hackathon. The animals come from past PetFinder.my listings, so they are not waiting today, and
          checkout is simulated. Pedigree’s Rescue Doodles matched children’s drawings to
          adoptable dogs in 2022, and we owe it a wave.
        </p>
        <a href="https://github.com/codeswithroh/strayline">Source code</a>
      </footer>
    </section>
  );
}
