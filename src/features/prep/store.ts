import type { CursorStore } from "@/features/stem/desk/cursor";
import { emptyProfile, parseProfile, type PrepProfile } from "@/features/prep/profile";
import {
  parseLocalProgress,
  type LocalProgress,
} from "@/features/stem/desk/localProgress";

/**
 * Prep storage schema v2 — everything personal-local.
 *
 * Keys (all under `prep_*` except the inherited progress/review keys):
 * - prep_profile: PrepProfile { v: 1, name }
 * - prep_notebook: StudyNote[] (no envelope version; validated per item)
 * - prep_pins: StudyPin[] (validated per item)
 * - prep_show_legacy: "1" cookie only (archive opt-in)
 * - simplework_local_progress: LocalProgress { v: 1, completed, lastSlug }
 * - simplework_local_review: LocalReviewQueue { v: 1, items }
 * - simplework_desk_cursor:* per-lesson cursors (opaque, preserved, never read here)
 *
 * v1 (010) → v2 is additive: v2 readers accept everything v1 wrote.
 * migrate() heals corrupt entries by resetting that key only — valid keys
 * are never touched, so there is no silent wipe.
 */

export const SCHEMA_VERSION = 2;

export type SittingStatus = "not_started" | "in_progress" | "done";

export interface TrackProgress {
  slug: string;
  status: SittingStatus;
  completedAt: number | null;
}

function readKey(store: CursorStore | null, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(store: CursorStore | null, key: string, value: string): void {
  if (!store) return;
  try {
    store.setItem(key, value);
  } catch {
    /* quota / private mode */
  }
}

function removeKey(store: CursorStore | null, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    /* ignore */
  }
}

/**
 * Heal one key: parse it, and on corruption reset to a safe default.
 * Returns true when the key was reset.
 */
function heal(
  store: CursorStore | null,
  key: string,
  parse: (raw: string) => boolean,
  fallback: string | null,
): boolean {
  const raw = readKey(store, key);
  if (raw === null) return false;
  let ok = false;
  try {
    ok = parse(raw);
  } catch {
    ok = false;
  }
  if (!ok) {
    if (fallback === null) removeKey(store, key);
    else writeKey(store, key, fallback);
    return true;
  }
  return false;
}

/** Idempotent v1 → v2 migration. Safe on fresh installs. Never drops valid data. */
export function migrate(store: CursorStore | null): { healed: string[] } {
  const healed: string[] = [];
  if (heal(store, "prep_profile", (raw) => parseProfile(raw) !== null, JSON.stringify(emptyProfile()))) {
    healed.push("prep_profile");
  }
  if (
    heal(
      store,
      "simplework_local_progress",
      (raw) => parseLocalProgress(raw) !== null,
      JSON.stringify({ v: 1, completed: [], lastSlug: null } satisfies LocalProgress),
    )
  ) {
    healed.push("simplework_local_progress");
  }
  if (
    heal(store, "prep_notebook", (raw) => Array.isArray(JSON.parse(raw)), JSON.stringify([]))
  ) {
    healed.push("prep_notebook");
  }
  if (heal(store, "prep_pins", (raw) => Array.isArray(JSON.parse(raw)), JSON.stringify([]))) {
    healed.push("prep_pins");
  }
  return { healed };
}

/** Per-sitting status for Track A slugs, from this-device progress. */
export function trackProgress(
  trackSlugs: readonly string[],
  progress: LocalProgress | null,
): TrackProgress[] {
  const completed = new Set(progress?.completed ?? []);
  return trackSlugs.map((slug) => ({
    slug,
    status: completed.has(slug)
      ? ("done" as const)
      : progress?.lastSlug === slug
        ? ("in_progress" as const)
        : ("not_started" as const),
    completedAt: null,
  }));
}

/** First track sitting worth opening: in-progress resume beats next not-done. */
export function nextSitting(
  playableSlugs: readonly string[],
  progress: LocalProgress | null,
): string | null {
  if (progress?.lastSlug && playableSlugs.includes(progress.lastSlug)) {
    if (!progress.completed.includes(progress.lastSlug)) return progress.lastSlug;
  }
  return playableSlugs.find((slug) => !progress?.completed.includes(slug)) ?? null;
}

export type { PrepProfile };
