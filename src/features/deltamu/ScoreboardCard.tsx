"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  rankScoreboardEntries,
  type ScoreboardEntry,
  type ScoreboardRange,
} from "./scoreboard";
import type { CloudSyncState } from "./useDeltaMuState";

interface ScoreboardApiResponse {
  authenticated: boolean;
  configured: boolean;
  entries?: ScoreboardEntry[];
  error?: string;
}

const SCOREBOARD_CACHE_TTL_MS = 30_000;
let scoreboardCache: {
  entries: ScoreboardEntry[];
  fetchedAt: number;
  refreshKey: number;
} | null = null;

function buildFooterNote(
  ranked: readonly ScoreboardEntry[],
  range: ScoreboardRange,
): string {
  if (ranked.length <= 1) {
    return "Just you so far — invite your friend to sign up at /signup to go head-to-head.";
  }

  const periodLabel = range === "week" ? "this week" : "all time";
  const valueFor = (e: ScoreboardEntry) =>
    range === "week" ? e.weeklyXp : e.totalXp;

  const leader = ranked[0];
  const second = ranked[1];
  const leaderXp = valueFor(leader);
  const secondXp = valueFor(second);

  if (leaderXp === secondXp) {
    return `Tied at the top (${leaderXp} XP) — next problem breaks it.`;
  }

  if (leader.isCurrentUser) {
    const diff = leaderXp - secondXp;
    return `You lead ${second.displayName} by ${diff} XP ${periodLabel}.`;
  }

  const me = ranked.find((e) => e.isCurrentUser);
  if (me) {
    const diff = leaderXp - valueFor(me);
    return `${diff} XP behind ${leader.displayName} ${periodLabel}.`;
  }

  return `${leader.displayName} leads with ${leaderXp} XP ${periodLabel}.`;
}

export function ScoreboardCard({
  syncMode,
  refreshKey,
  embedded = false,
}: {
  syncMode: CloudSyncState;
  refreshKey: number;
  embedded?: boolean;
}) {
  const [range, setRange] = useState<ScoreboardRange>("week");
  const [entries, setEntries] = useState<ScoreboardEntry[]>(
    () => scoreboardCache?.entries ?? [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualTick, setManualTick] = useState(0);

  const loadScoreboard = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/deltamu/scoreboard", {
          cache: "no-store",
          signal,
        });
        if (!res.ok) {
          setError("Couldn’t load standings right now.");
          return;
        }
        const json = (await res.json()) as ScoreboardApiResponse;
        if (json.error) {
          setError(json.error);
          return;
        }
        if (Array.isArray(json.entries)) {
          scoreboardCache = {
            entries: json.entries,
            fetchedAt: Date.now(),
            refreshKey,
          };
          setEntries(json.entries);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("Couldn’t load standings right now.");
      } finally {
        setLoading(false);
      }
    },
    [refreshKey],
  );

  useEffect(() => {
    if (syncMode === "local") {
      scoreboardCache = null;
      return;
    }
    if (syncMode !== "cloud" && syncMode !== "error") return;
    if (
      manualTick === 0 &&
      scoreboardCache &&
      scoreboardCache.refreshKey === refreshKey &&
      Date.now() - scoreboardCache.fetchedAt < SCOREBOARD_CACHE_TTL_MS
    ) {
      setEntries(scoreboardCache.entries);
      return;
    }
    const controller = new AbortController();
    void loadScoreboard(controller.signal);
    return () => controller.abort();
  }, [syncMode, refreshKey, manualTick, loadScoreboard]);

  if (syncMode === "checking") {
    return null;
  }

  if (syncMode === "local") {
    return (
      <section aria-labelledby="scoreboard-heading">
        <div
          className={
            embedded
              ? "min-w-0"
              : "flex flex-wrap items-center justify-between gap-3 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3"
          }
        >
          <div className="flex min-w-0 items-center gap-3">
            {embedded ? null : <StandingsMark />}
            <div className="min-w-0">
              <h2
                id="scoreboard-heading"
                className={
                  embedded
                    ? "os-kicker text-[var(--muted)]"
                    : "text-sm font-semibold text-[var(--ink)]"
                }
              >
                Weekly Standings
              </h2>
              <p className="mt-2 text-xs text-[var(--muted)]">
                Sign in to compare weekly XP and streaks with your study partner.
              </p>
            </div>
          </div>

          <Link
            href="/login"
            className="mt-3 inline-flex min-h-11 shrink-0 items-center border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
          >
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  const ranked = rankScoreboardEntries(entries, range);
  const leaderXp =
    ranked.length > 0
      ? range === "week"
        ? ranked[0].weeklyXp
        : ranked[0].totalXp
      : 0;

  return (
    <section
      aria-labelledby="scoreboard-heading"
      className={embedded ? "min-w-0" : "min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4"}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {embedded ? null : <StandingsMark />}
          <h2 id="scoreboard-heading" className={embedded ? "os-kicker text-[var(--muted)]" : "prep-title"}>
            Weekly Standings
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Scoreboard timeframe"
            className="inline-flex rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setRange("week")}
              className={
                range === "week"
                  ? "inline-flex min-h-10 items-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)]"
                  : "inline-flex min-h-10 items-center rounded-[calc(var(--radius)-2px)] border border-transparent px-3 text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              }
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setRange("all")}
              className={
                range === "all"
                  ? "inline-flex min-h-10 items-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)]"
                  : "inline-flex min-h-10 items-center rounded-[calc(var(--radius)-2px)] border border-transparent px-3 text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              }
            >
              All Time
            </button>
          </div>

          <button
            type="button"
            onClick={() => setManualTick((n) => n + 1)}
            disabled={loading}
            aria-label="Refresh scoreboard"
            title="Refresh standings"
            className="inline-flex h-10 w-10 items-center justify-center border border-[var(--hairline)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:border-[var(--hairline)] disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)]"
          >
            <RefreshMark spinning={loading} />
          </button>
        </div>
      </div>

      {error ? (
        <p className="mt-4 text-xs text-[var(--muted)]">{error}</p>
      ) : ranked.length === 0 ? (
        <p className="mt-4 text-xs text-[var(--muted)]">
          {loading ? "Loading standings…" : "No standings synced yet."}
        </p>
      ) : (
        <>
          <ol className="mt-3 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
            {ranked.map((entry, idx) => {
              const rank = idx + 1;
              const primaryXp =
                range === "week" ? entry.weeklyXp : entry.totalXp;
              const barPct =
                leaderXp > 0
                  ? Math.max(4, Math.round((primaryXp / leaderXp) * 100))
                  : 0;
              const isLeader = rank === 1;

              return (
                <li
                  key={entry.entryKey}
                  className="py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={
                          isLeader
                            ? "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] font-mono text-[11px] font-semibold text-[var(--accent)]"
                            : "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] font-mono text-[11px] text-[var(--muted)]"
                        }
                      >
                        #{rank}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-[var(--ink)]">
                            {entry.displayName}
                          </span>
                          {entry.isCurrentUser ? (
                            <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                              you
                            </span>
                          ) : null}
                        </div>
                        <p className="tabular font-mono text-[11px] text-[var(--muted)]">
                          Today {entry.todayXp} XP · {entry.streakDays}d streak ·{" "}
                          {entry.masteredCount}/{entry.totalNodes} mastered
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                      {primaryXp} XP
                    </span>
                  </div>

                  <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                    <div
                      className={
                        isLeader
                          ? "h-full rounded-full bg-[var(--accent)] transition-all"
                          : "h-full rounded-full bg-[var(--muted)]/45 transition-all"
                      }
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>

          <p className="tabular mt-3 text-xs text-[var(--muted)]">
            {buildFooterNote(ranked, range)}
          </p>
        </>
      )}
    </section>
  );
}

function StandingsMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden>
      <path
        d="M4 2.5h8v2.2a4 4 0 0 1-8 0V2.5z"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.25"
      />
      <path
        d="M4.2 4H2.6A2.2 2.2 0 0 0 4.8 6.4M11.8 4h1.6A2.2 2.2 0 0 1 11.2 6.4M8 8.6v2M5.5 13.5h5"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.25"
      />
    </svg>
  );
}

function RefreshMark({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 ${spinning ? "animate-spin" : ""}`}
      aria-hidden
    >
      <path
        d="M13 8a5 5 0 1 1-1.4-3.4"
        fill="none"
        stroke="var(--muted)"
        strokeWidth="1.25"
      />
      <path d="M13 2.5V5h-2.5" fill="none" stroke="var(--muted)" strokeWidth="1.25" />
    </svg>
  );
}
