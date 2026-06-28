/**
 * Pure, dependency-free stat helpers for the progress dashboard.
 *
 * Kept side-effect free (no Supabase, no Date.now() baked in — the caller
 * supplies "today") so the formatting + streak maths are unit-testable in
 * isolation. The dashboard query layer feeds these raw rows; these turn them
 * into the calm, quiet numbers the page renders.
 */

/**
 * Render a duration in seconds as a calm, compact label:
 *   0        → "0m"
 *   45       → "0m"      (sub-minute rounds down — we never inflate effort)
 *   90       → "1m"
 *   3600     → "1h"
 *   8100     → "2h 15m"
 *
 * Negative / non-finite input is treated as zero so a bad row can't crash the
 * card or print "NaN".
 */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "0m";

  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${minutes}m`;
}

/** ISO `YYYY-MM-DD` for a Date, in UTC (matches Postgres `date` columns). */
export function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The last `n` calendar days as `YYYY-MM-DD` keys, most-recent first, anchored
 * on `reference` (a `YYYY-MM-DD` string). Computed in UTC so it lines up with
 * the `activity_days.day` date column regardless of server timezone.
 */
export function lastNDayKeys(reference: string, n: number): string[] {
  const out: string[] = [];
  const base = new Date(`${reference}T00:00:00Z`);
  for (let i = 0; i < n; i++) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    out.push(toDayKey(d));
  }
  return out;
}

export interface StudyStreak {
  /** Size of the look-back window (e.g. 7). */
  windowDays: number;
  /** How many of the last `windowDays` had study activity. */
  studiedCount: number;
  /**
   * Consecutive studied days ending today — forgiving of a not-yet-studied
   * today (a streak ending yesterday still counts so the morning doesn't read
   * as a broken streak).
   */
  currentStreak: number;
}

/**
 * Summarise study activity into a calm streak: how many of the last
 * `windowDays` were studied, plus a forgiving consecutive-day count. No fire
 * emoji, no pressure — just a quiet "you've been showing up" signal.
 *
 * @param studied   the set/list of studied `YYYY-MM-DD` day keys
 * @param reference "today" as a `YYYY-MM-DD` key (caller supplies it)
 */
export function studyStreak(
  studied: Iterable<string>,
  reference: string,
  windowDays = 7,
): StudyStreak {
  const set = studied instanceof Set ? studied : new Set(studied);

  const window = lastNDayKeys(reference, Math.max(0, windowDays));
  const studiedCount = window.reduce(
    (acc, day) => (set.has(day) ? acc + 1 : acc),
    0,
  );

  // Walk back day-by-day; today not-yet-studied is forgiven once (i === 0).
  const scan = lastNDayKeys(reference, 366);
  let currentStreak = 0;
  for (let i = 0; i < scan.length; i++) {
    if (set.has(scan[i])) {
      currentStreak += 1;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }

  return { windowDays, studiedCount, currentStreak };
}

/** How the "Continue" call-to-action is framed. Mirrors `ContinueTarget.kind`. */
export type ContinueKind = "resume" | "next" | "start" | "review";

/**
 * The verb for the prominent "Continue" button, chosen from how the target was
 * framed. Keeps the CTA honest — "Resume" only when there's something to pick
 * back up, "Start" for a clean slate — without ever shouting.
 */
export function continueVerb(kind: ContinueKind): string {
  switch (kind) {
    case "resume":
      return "Resume";
    case "review":
      return "Review";
    case "start":
      return "Start";
    case "next":
    default:
      return "Continue";
  }
}

/**
 * The quiet, encouraging streak label — deliberately gentle and never
 * gamified. Examples:
 *   0 of 7  → "No sessions in the last 7 days — a fresh start whenever you like"
 *   3 of 7  → "Studied 3 of the last 7 days"
 *   7 of 7  → "Studied every one of the last 7 days"
 */
export function studyStreakLabel(streak: StudyStreak): string {
  const { studiedCount, windowDays } = streak;
  if (studiedCount <= 0) {
    return `No sessions in the last ${windowDays} days — a fresh start whenever you like`;
  }
  if (studiedCount >= windowDays) {
    return `Studied every one of the last ${windowDays} days`;
  }
  return `Studied ${studiedCount} of the last ${windowDays} days`;
}
