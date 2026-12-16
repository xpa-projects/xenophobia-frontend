import type { MetadataRoute } from "next";
import { APP_BACKGROUND, APP_SHORT_NAME } from "@/lib/app-identity";

/** What an installed site is called and looks like (spec site-pwa). Icons: scripts/make-app-icons.mjs. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "XenoPhobiA",
    short_name: APP_SHORT_NAME,
    description: "XPA 團隊官方網站：派對、內戰、賽車與會員專區。",
    lang: "zh-Hant-TW",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: APP_BACKGROUND,
    theme_color: APP_BACKGROUND,
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
