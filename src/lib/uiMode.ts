import { usePreferences } from "@/stores/preferences";

/**
 * The uiMode flag is retired: the running app is Simple-Mode-only. The only
 * live seam left here is the learnv3 hook below.
 *
 * learnv3 — the reconceived "bench" Simple Mode (a flagged sub-mode, left intact).
 */
export function useLearnv3(): boolean {
  return usePreferences((s) => s.uiMode === "simple" && s.learnv3);
}
