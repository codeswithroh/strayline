import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const LISTINGS = "/listings/gallery.json";

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  env: existsSync(`public${LISTINGS}`) ? { NEXT_PUBLIC_GALLERY_URL: LISTINGS } : {},
};

export default config;
