import { useEffect, useState } from "react";

/**
 * learnv3 — the flagged "bench" sub-mode of the deep-work player. In the Vite
 * app this read a zustand preferences store; here it's a simple client flag so
 * the path is preserved without dragging in a persisted store.
 *
 * The flag is OFF by default. Turn it on for a session by setting
 * `localStorage.learnv3 = "1"` (or `?learnv3=1` once, which sticks). When ON,
 * the lesson renders the 5-movement spine + MovementHeader instead of the
 * 7-node StageRail; the underlying state machine is identical either way.
 *
 * SSR-safe: returns false on the server / first paint, then reconciles on mount.
 */
export function useLearnv3(): boolean {
  const [on, setOn] = useState(false);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get("learnv3") === "1") {
        window.localStorage.setItem("learnv3", "1");
      } else if (url.searchParams.get("learnv3") === "0") {
        window.localStorage.removeItem("learnv3");
      }
      setOn(window.localStorage.getItem("learnv3") === "1");
    } catch {
      setOn(false);
    }
  }, []);

  return on;
}
