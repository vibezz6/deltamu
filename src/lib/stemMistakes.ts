// STEM Mistake Memory — persistent, cross-session record of the specific
// problems a learner got wrong inside Simple Mode deep-work lessons.
//
// WHY THIS EXISTS:
// PureSTEMLesson computes rich, granular mistake data every session (which step,
// which problem, what error type) and then throws all of it away on unmount.
// This module gives that data a home so it can power personalized review
// ("Sharpen" sessions) — deliberate practice on your *actual* weaknesses,
// spaced over time. It is the STEM equivalent of the SAT mistake log.

import { readJsonArraySafe, writeJson } from "@/lib/storageJson";
import { generateId } from "@/lib/utils/generateId";
import { recordStudyActivity } from "@/lib/studyActivity";

export const STEM_MISTAKES_KEY = "learnv2_stem_mistakes_v1";
export const STEM_MISTAKES_UPDATED_EVENT = "learnv2-stem-mistakes-updated";

export type StemMistakeType =
  | "conceptual"
  | "calculation"
  | "attention"
  | "time-management"
  | "misunderstanding";
export type StemFocusArea = "math" | "cs" | "science";

export interface StemMistake {
  id: string;
  lessonId: string;
  lessonTitle: string;
  focus: StemFocusArea;
  nodeId?: string;
  step: string;
  problem: string;
  solution?: string;
  explanation?: string;
  type: StemMistakeType;
  createdAt: number;
  timesReviewed: number;
  lastReviewedAt?: number;
  streak: number;
  mastered: boolean;
}

export interface AddStemMistakeInput {
  lessonId: string;
  lessonTitle: string;
  focus: StemFocusArea;
  nodeId?: string;
  step: string;
  problem: string;
  solution?: string;
  explanation?: string;
  type: StemMistakeType;
}

export function notifyStemMistakesUpdated(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(STEM_MISTAKES_UPDATED_EVENT));
}

function isValidMistake(v: unknown): v is StemMistake {
  if (!v || typeof v !== "object") return false;
  const m = v as Partial<StemMistake>;
  return (
    typeof m.id === "string" &&
    typeof m.lessonId === "string" &&
    typeof m.lessonTitle === "string" &&
    (m.focus === "math" || m.focus === "cs" || m.focus === "science") &&
    typeof m.step === "string" &&
    typeof m.problem === "string" &&
    typeof m.type === "string" &&
    typeof m.createdAt === "number" &&
    typeof m.timesReviewed === "number" &&
    typeof m.streak === "number" &&
    typeof m.mastered === "boolean"
  );
}

function loadRaw(s: Storage = localStorage): StemMistake[] {
  return readJsonArraySafe(s, STEM_MISTAKES_KEY, isValidMistake);
}

function saveRaw(e: StemMistake[], s: Storage = localStorage): void {
  writeJson(s, STEM_MISTAKES_KEY, e);
  notifyStemMistakesUpdated();
}

/** Two attempts at the same problem text within a lesson collapse into one entry. */
function dedupeKey(m: { lessonId: string; problem: string }): string {
  return `${m.lessonId}::${m.problem.trim().slice(0, 80)}`;
}

export function getAllStemMistakes(s: Storage = localStorage): StemMistake[] {
  return loadRaw(s);
}

/** Active = not yet mastered. These feed Sharpen sessions. */
export function getActiveStemMistakes(s: Storage = localStorage): StemMistake[] {
  return loadRaw(s).filter((m) => !m.mastered);
}

export function getActiveStemMistakeCount(s: Storage = localStorage): number {
  return getActiveStemMistakes(s).length;
}

/**
 * Record a mistake. If the same problem from the same lesson is already logged
 * and not yet mastered, leave the existing entry (don't double-count) but reset
 * its streak — a repeat miss means it's still weak.
 */
export function addStemMistake(
  input: AddStemMistakeInput,
  s: Storage = localStorage,
): StemMistake | null {
  const problem = input.problem.trim();
  if (!problem) return null;
  const all = loadRaw(s);
  const key = dedupeKey({ lessonId: input.lessonId, problem });
  const idx = all.findIndex((m) => dedupeKey(m) === key && !m.mastered);
  if (idx >= 0) {
    // A repeat miss means it's still weak: reset the streak AND clear lastReviewedAt
    // so the next Sharpen treats it as due NOW, rather than honoring the prior
    // review's (now-stale) interval and hiding it for up to a day.
    all[idx] = { ...all[idx], streak: 0, type: input.type, lastReviewedAt: undefined };
    saveRaw(all, s);
    return all[idx];
  }
  const entry: StemMistake = {
    id: generateId(),
    lessonId: input.lessonId,
    lessonTitle: input.lessonTitle,
    focus: input.focus,
    nodeId: input.nodeId,
    step: input.step,
    problem,
    solution: input.solution,
    explanation: input.explanation,
    type: input.type,
    createdAt: Date.now(),
    timesReviewed: 0,
    streak: 0,
    mastered: false,
  };
  all.push(entry);
  saveRaw(all, s);
  return entry;
}

/** Bulk-record a session's mistakes. Returns the number of NEW entries added. */
export function recordSessionMistakes(
  inputs: AddStemMistakeInput[],
  s: Storage = localStorage,
): number {
  let added = 0;
  for (const input of inputs) {
    const before = getActiveStemMistakeCount(s);
    addStemMistake(input, s);
    if (getActiveStemMistakeCount(s) > before) added++;
  }
  if (inputs.length) {
    recordStudyActivity({
      type: "notes_updated",
      meta: { stemMistakesLogged: inputs.length },
    });
  }
  return added;
}

/** Streak at which a mistake is considered mastered and leaves the active queue —
 *  four correct spaced recalls across the expanding ladder (1d→3d→7d→16d). */
export const SHARPEN_MASTERY_STREAK = 4;

/**
 * Mark the result of a Sharpen attempt.
 * Correct → streak++ (SHARPEN_MASTERY_STREAK in a row = mastered, leaves the queue).
 * Wrong → streak resets to 0 (back to the shortest interval).
 */
export function recordSharpenResult(
  id: string,
  correct: boolean,
  s: Storage = localStorage,
  now: number = Date.now(),
): void {
  const all = loadRaw(s);
  const idx = all.findIndex((m) => m.id === id);
  if (idx < 0) return;
  const m = all[idx];
  const streak = correct ? m.streak + 1 : 0;
  all[idx] = {
    ...m,
    timesReviewed: m.timesReviewed + 1,
    lastReviewedAt: now,
    streak,
    mastered: streak >= SHARPEN_MASTERY_STREAK,
  };
  saveRaw(all, s);
}

export function deleteStemMistake(id: string, s: Storage = localStorage): void {
  saveRaw(loadRaw(s).filter((m) => m.id !== id), s);
}

export function clearMasteredStemMistakes(s: Storage = localStorage): void {
  saveRaw(loadRaw(s).filter((m) => !m.mastered), s);
}

/** Count of active mistakes grouped by type — powers the "weak spot" summary. */
export function getStemMistakeTypeBreakdown(
  s: Storage = localStorage,
): Record<StemMistakeType, number> {
  const b: Record<StemMistakeType, number> = {
    conceptual: 0,
    calculation: 0,
    attention: 0,
    "time-management": 0,
    misunderstanding: 0,
  };
  for (const m of getActiveStemMistakes(s)) b[m.type]++;
  return b;
}

/** The learner's single most common active mistake type, or null if none. */
export function getTopStemMistakeType(
  s: Storage = localStorage,
): { type: StemMistakeType; count: number } | null {
  const b = getStemMistakeTypeBreakdown(s);
  let top: StemMistakeType | null = null;
  let max = 0;
  for (const [t, c] of Object.entries(b) as [StemMistakeType, number][]) {
    if (c > max) {
      max = c;
      top = t;
    }
  }
  return top ? { type: top, count: max } : null;
}
