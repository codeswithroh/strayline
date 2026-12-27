import type { Metadata } from "next";
import { Draw } from "./Draw";

export const metadata: Metadata = { title: "Draw your pet · Strayline" };

export default function DrawPage() {
  return <Draw />;
}
