import type { ContinueKind, StudyStreak } from "./stats";

/**
 * Shared dashboard view-model types.
 *
 * Kept free of `server-only` so both the live query layer and the bundled demo
 * can produce the exact same shape — the page renders one component regardless
 * of source, and a screenshot of the demo matches the connected experience.
 */

/** The prominent "Continue" call-to-action target. */
export interface ContinueTarget {
  /** Where the CTA points. */
  href: string;
  /** The lesson / destination title. */
  label: string;
  /** A short, calm lead-in (e.g. the topic, or "Next up"). */
  context: string;
  /** How we framed it — drives the verb ("Resume" / "Continue" / "Start"). */
  kind: ContinueKind;
}

export interface DashboardStats {
  /** Total focused time across all lessons, in seconds. */
  focusedSeconds: number;
  /** Count of completed lessons. */
  lessonsCompleted: number;
  /** Distinct topics with at least one completed lesson. */
  topicsTouched: number;
  /** Calm, quiet study streak from activity days. */
  streak: StudyStreak;
  /** The resume / next-lesson CTA, or null when there's nothing to point at. */
  continue: ContinueTarget | null;
  /** True when these are sample numbers (unconfigured / signed out). */
  preview: boolean;
}
