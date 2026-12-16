// The service worker (spec site-pwa) does one thing: when a page cannot be reached, it shows
// /offline.html instead of the browser's error page. It stores nothing else, so no site content or
// member data ever stays on the device, and it touches no other request (uploads, Server Actions,
// images, videos, API calls).
//
// VERSION is the hash of offline.html; `npm run app:icons` updates it and sw.test.ts checks it.
// To switch the worker off, see「安裝與離線」in the portal's CLAUDE.md. Never just delete this file:
// browsers that already have the worker would keep it.
const VERSION = "e25e186091ab";
const CACHE_PREFIX = "xpa-offline-";
const CACHE = CACHE_PREFIX + VERSION;
const OFFLINE_PAGE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE_PAGE, { cache: "reload" }))),
  );
  // Nothing depends on which version runs, so a new one need not wait for every tab to close.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE).map((name) => caches.delete(name)),
      );
      // The browser asks for the page while the worker starts, so opening a page is not slower.
      await self.registration.navigationPreload?.enable();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || event.request.mode !== "navigate") return;
  event.respondWith(openPage(event));
});

async function openPage(event) {
  try {
    // Whatever the server answers is shown as it is, a 404 or 502 too; only a failed connection throws.
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch {
    return (await caches.match(OFFLINE_PAGE)) ?? Response.error();
  }
}
