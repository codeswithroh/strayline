import type { Metadata } from "next";
import { Study } from "./Study";

export const metadata: Metadata = {
  title: "Draw three pets · Strayline",
  description: "Three quick drawings, about three minutes. No account.",
  robots: { index: false },
};

export default function StudyPage() {
  return <Study />;
}
