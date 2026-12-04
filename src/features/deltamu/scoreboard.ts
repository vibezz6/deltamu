import { getDailyStats } from "./taskFeed";
import type { DeltaMuState } from "./types";

export interface ScoreboardEntry {
  entryKey: string;
  displayName: string;
  weeklyXp: number;
  todayXp: number;
  totalXp: number;
  masteredCount: number;
  totalNodes: number;
  streakDays: number;
  lastActiveAt: number | null;
  isCurrentUser: boolean;
}

export type ScoreboardRange = "week" | "all";

/**
 * Resolve a display-safe name for the scoreboard. Never leaks email addresses
 * or synthetic username suffixes.
 */
export function toSafeDisplayName(
  displayName?: string | null,
  email?: string | null,
): string {
  const cleaned = displayName?.trim();
  if (cleaned) {
    return cleaned.slice(0, 40);
  }

  const emailTrimmed = email?.trim();
  if (emailTrimmed) {
    const localPart = emailTrimmed.split("@")[0]?.trim();
    if (localPart) {
      return localPart.slice(0, 40);
    }
  }

  return "Learner";
}

/**
 * Summarize a learner's study state into scoreboard metrics.
 */
export function computeScoreboardMetrics(
  state: DeltaMuState,
  now = Date.now(),
): Omit<ScoreboardEntry, "entryKey" | "displayName" | "isCurrentUser"> {
  const stats = getDailyStats(state, now);
  const weeklyXp = stats.last14Days
    .slice(-7)
    .reduce((sum, day) => sum + day.xp, 0);

  let lastActiveAt: number | null = null;
  for (const ev of state.events) {
    if (lastActiveAt === null || ev.createdAt > lastActiveAt) {
      lastActiveAt = ev.createdAt;
    }
  }

  return {
    weeklyXp,
    todayXp: stats.todayXp,
    totalXp: stats.totalXp,
    masteredCount: stats.masteredCount,
    totalNodes: stats.totalNodes,
    streakDays: stats.streakDays,
    lastActiveAt,
  };
}

/**
 * Return a sorted copy of scoreboard entries for the selected time window.
 */
export function rankScoreboardEntries(
  entries: readonly ScoreboardEntry[],
  range: ScoreboardRange,
): ScoreboardEntry[] {
  return [...entries].sort((a, b) => {
    if (range === "week") {
      return (
        b.weeklyXp - a.weeklyXp ||
        b.todayXp - a.todayXp ||
        b.masteredCount - a.masteredCount ||
        b.totalXp - a.totalXp ||
        a.displayName.localeCompare(b.displayName)
      );
    }

    return (
      b.totalXp - a.totalXp ||
      b.masteredCount - a.masteredCount ||
      b.weeklyXp - a.weeklyXp ||
      b.streakDays - a.streakDays ||
      a.displayName.localeCompare(b.displayName)
    );
  });
}
