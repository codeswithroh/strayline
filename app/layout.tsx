import type { Metadata, Viewport } from "next";
import { Darumadrop_One, Figtree } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Darumadrop_One({ weight: "400", subsets: ["latin"], variable: "--display" });
const body = Figtree({ subsets: ["latin"], variable: "--body" });

export const metadata: Metadata = {
  title: "Strayline",
  description: "Draw your pet. Meet the rescue animal it looks like. Help pay for something they need.",
};

export const viewport: Viewport = { themeColor: "#18342f" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
