/*
 * Kill-switch service worker.
 *
 * The previous Vite build of Simplework registered a service worker at /sw.js
 * that cached an app shell (loading /assets/*.js that no longer exist). The
 * Next.js app ships NO service worker, so any stale registration keeps serving
 * that dead shell and shows returning visitors a blank white screen.
 *
 * When a browser with the old worker checks /sw.js for an update, it now gets
 * THIS script: it clears every cache, unregisters itself, and reloads open
 * tabs so they fetch the live Next.js app. After it runs once, no service
 * worker remains on the origin. Nothing in the app registers this file; it
 * exists only so the stale worker has something valid to update to.
 */

self.addEventListener("install", () => {
  // Replace the stale worker immediately instead of waiting for tabs to close.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // 1) Drop every cache the old worker created.
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch {
        /* no caches / unsupported — ignore */
      }

      // 2) Take control of open clients, then remove this registration.
      try {
        await self.clients.claim();
      } catch {
        /* ignore */
      }
      try {
        await self.registration.unregister();
      } catch {
        /* ignore */
      }

      // 3) Reload open tabs so they load the live app, not the dead cache.
      try {
        const clients = await self.clients.matchAll({ type: "window" });
        for (const client of clients) {
          client.navigate(client.url);
        }
      } catch {
        /* ignore */
      }
    })(),
  );
});
