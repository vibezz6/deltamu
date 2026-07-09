// Dwell timing — the "think on paper first" delays before reveal/answer unlock.
// Ported from the Vite app (v1.0.0-vite) unchanged.
//
// In normal use these enforce desirable difficulty (you must sit with the
// problem before the app lets you reveal). Under E2E we bypass them so a full
// lesson can be walked quickly and deterministically: set localStorage
// "simplework_e2e_fastdwell" = "1" (the e2e seed does this). Production
// behaviour is unchanged unless that flag is present.
// Also honors the legacy "learnv2_e2e_fastdwell" key for one release.

export const E2E_FASTDWELL_KEY = "simplework_e2e_fastdwell";
const LEGACY_E2E_FASTDWELL_KEY = "learnv2_e2e_fastdwell";

export function isFastDwell(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const ls = window.localStorage;
    return ls.getItem(E2E_FASTDWELL_KEY) === "1" || ls.getItem(LEGACY_E2E_FASTDWELL_KEY) === "1";
  } catch {
    return false;
  }
}

/** Milliseconds to wait for a dwell gate; ~0 under E2E fast mode. */
export function dwellMs(seconds: number): number {
  return isFastDwell() ? 10 : seconds * 1000;
}
