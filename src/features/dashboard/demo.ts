/**
 * Bundled demo dashboard — the sample numbers shown when Supabase is
 * unconfigured (or no one is signed in). It produces the exact
 * {@link DashboardStats} shape the live query layer returns, so the page
 * renders one component either way and a screenshot of the preview matches the
 * connected experience.
 *
 * Deliberately calm and deterministic (no clock, no randomness) so the
 * unconfigured screenshot is stable: a few hours of focus, a handful of
 * completed lessons, three topics touched, and a quiet "4 of the last 7 days"
 * streak. Always flagged `preview: true` so the page can mark it clearly.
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
        context: "Pick up where you left off",
        kind: "resume" as const,
      }
    : {
        href: "/learn",
        label: "Start your first lesson",
        context: "Begin with the basics",
        kind: "start" as const,
      };

  return {
    // 4h 25m — enough to look lived-in, never inflated.
    focusedSeconds: 4 * 3600 + 25 * 60,
    lessonsCompleted: 7,
    topicsTouched: 3,
    streak: { windowDays: 7, studiedCount: 4, currentStreak: 2 },
    continue: continueTarget,
    preview: true,
  };
}
