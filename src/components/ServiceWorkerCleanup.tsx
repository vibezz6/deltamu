"use client";

import { useEffect } from "react";

/**
 * Self-heal for returning visitors.
 *
 * The previous Vite build of Simplework registered a service worker on this
 * origin (and cached an index.html that loads /src/main.tsx). The Next.js app
 * ships NO service worker, so any stale registration would keep serving the old
 * shell and break the page. On load we unregister every service worker and drop
 * their caches. Harmless when there are none. Remove if/when we ship our own SW.
 */
export function ServiceWorkerCleanup() {
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const registration of registrations) {
            void registration.unregister();
          }
        })
        .catch(() => {
          /* nothing to clean up */
        });
    }
    if (typeof caches !== "undefined") {
      caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            void caches.delete(key);
          }
        })
        .catch(() => {
          /* nothing to clean up */
        });
    }
  }, []);

  return null;
}
