"use client";

import { useEffect } from "react";

async function register() {
  try {
    // No HTTP cache for the worker itself, so a new offline page (or a switched-off worker) arrives at once.
    await navigator.serviceWorker?.register("/sw.js", { scope: "/", updateViaCache: "none" });
  } catch {
    // Blocked or failed: the site works the same, only without the offline page.
  }
}

/**
 * Registers the offline page's service worker (public/sw.js, spec site-pwa) once the page has loaded.
 * Production only: in development a worker would sit between the browser and hot reloading.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (document.readyState === "complete") {
      void register();
      return;
    }
    const onLoad = () => void register();
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);
  return null;
}
