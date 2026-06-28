// Dwell timing — the "think on paper first" delays before reveal/answer unlock.
// Ported from the Vite app (v1.0.0-vite) unchanged.
//
// In normal use these enforce desirable difficulty (you must sit with the
// problem before the app lets you reveal). Under E2E we bypass them so a full
// lesson can be walked quickly and deterministically: set localStorage
// "learnv2_e2e_fastdwell" = "1" (the e2e seed does this). Production behaviour
// is unchanged unless that flag is present.

export function isFastDwell(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("learnv2_e2e_fastdwell") === "1";
  } catch {
    return false;
  }
}

/** Milliseconds to wait for a dwell gate; ~0 under E2E fast mode. */
export function dwellMs(seconds: number): number {
  return isFastDwell() ? 10 : seconds * 1000;
}
