type UpdateListener = () => void;

let registration: ServiceWorkerRegistration | null = null;
let updateListener: UpdateListener | null = null;

export function onServiceWorkerUpdate(listener: UpdateListener): () => void {
  updateListener = listener;
  if (typeof window !== "undefined") {
    window.learnv2TestSwUpdate = () => updateListener?.();
  }
  return () => {
    if (updateListener === listener) updateListener = null;
  };
}

export function applyServiceWorkerUpdate(): void {
  registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
}

export function registerAppServiceWorker(): void {
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return;

  const register = () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`.replace(/\/+/g, "/"))
      .then((reg) => {
        registration = reg;

        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller &&
              updateListener
            ) {
              updateListener();
            }
          });
        });

        if (reg.waiting && navigator.serviceWorker.controller && updateListener) {
          updateListener();
        }
      })
      .catch(() => {
        // optional offline shell
      });
  };

  if (document.readyState === "loading") {
    window.addEventListener("load", register);
  } else {
    register();
  }

  const hadControllerAtLoad = !!navigator.serviceWorker.controller;
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // First install should not reload; only apply waiting updates.
    if (!hadControllerAtLoad) return;
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}
