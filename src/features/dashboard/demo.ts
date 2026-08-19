/**
 * Bundled demo dashboard — the sample numbers shown when Supabase is
 * unconfigured (or no one is signed in). It produces the exact
 * {@link DashboardStats} shape the live query layer returns, so the page
 * renders one component either way and a screenshot of the preview matches the
 * connected experience.
 *
 * Honest zeros until this-device progress exists. Always flagged
 * `preview: true` so the page can mark it clearly.
 */

import { getSampleLessons } from "@/features/stem/sampleLessons";
import type { DashboardStats } from "./types";

/** Sample stats for the unconfigured / signed-out dashboard preview. */
export function demoDashboardStats(): DashboardStats {
  const first = getSampleLessons()[0];

  const continueTarget = first
    ? {
        href: `/learn/${first.slug}`,
        label: first.title,
        context: "Begin with the basics",
        kind: "start" as const,
      }
    : {
        href: "/learn",
        label: "Start your first lesson",
        context: "Begin with the basics",
        kind: "start" as const,
      };

  return {
    focusedSeconds: 0,
    lessonsCompleted: 0,
    topicsTouched: 0,
    streak: { windowDays: 7, studiedCount: 0, currentStreak: 0 },
    continue: continueTarget,
    preview: true,
  };
}
