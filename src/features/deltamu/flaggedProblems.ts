import type { DifficultyLevel } from "./difficulty";

/**
 * Device-local flags for problems that looked off.
 * Kept off `deltamu_state_v1` so mastery, sync, backup, and reset never see them.
 */
export const DELTAMU_FLAGGED_PROBLEMS_KEY = "deltamu_flagged_problems_v1";

const MAX_FLAGGED_PROBLEMS = 40;
const MAX_NOTE_LENGTH = 160;

export interface FlaggedProblemRecord {
  id: string;
  nodeId: string;
  patternId: string | null;
  seed: number | null;
  difficulty: DifficultyLevel | null;
  prompt: string;
  answer: string;
  userAnswer: string;
  note: string;
  createdAt: number;
}

export type UpsertFlaggedProblemInput = FlaggedProblemRecord & {
  /** Replace a saved note even when `note` is empty. */
  overwriteNote?: boolean;
};

export interface FlaggedProblemsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function defaultStorage(): FlaggedProblemsStorage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function resolveStorage(
  storage?: FlaggedProblemsStorage | null,
): FlaggedProblemsStorage | null {
  if (storage === undefined) return defaultStorage();
  return storage;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function seedFromSuffix(suffix: string): number | null {
  if (!/^[0-9a-z]+$/i.test(suffix)) return null;
  const value = Number.parseInt(suffix, 36);
  if (!Number.isSafeInteger(value) || value < 0) return null;
  return value;
}

/**
 * Seed suffix from `finishProblem`: `${nodeId}-d${difficulty}-${seed36}` or `${nodeId}-${seed36}`.
 * Tries the known difficulty, then `-d[123]-`, then a plain hyphen after `nodeId`.
 */
export function parseSeedFromProblemId(
  id: string,
  nodeId: string,
  difficulty?: DifficultyLevel | null,
): number | null {
  if (!id || !nodeId) return null;
  const stem = `${nodeId}-`;
  if (!id.startsWith(stem)) return null;

  if (difficulty === 1 || difficulty === 2 || difficulty === 3) {
    const prefix = `${nodeId}-d${difficulty}-`;
    if (id.startsWith(prefix)) return seedFromSuffix(id.slice(prefix.length));
  }

  const marked = new RegExp(`^${escapeRegExp(nodeId)}-d([123])-(.+)$`);
  const markedMatch = marked.exec(id);
  if (markedMatch?.[2] !== undefined) return seedFromSuffix(markedMatch[2]);

  return seedFromSuffix(id.slice(stem.length));
}

/** Collapse whitespace and newlines, trim, and keep at most 160 characters. */
export function sanitizeFlagNote(note: string): string {
  return note.replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_LENGTH);
}

function isDifficulty(value: unknown): value is DifficultyLevel | null {
  return value === null || value === 1 || value === 2 || value === 3;
}

function isSeed(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
  );
}

function sanitizeFlaggedProblem(value: unknown): FlaggedProblemRecord | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || row.id.length === 0) return null;
  if (typeof row.nodeId !== "string" || row.nodeId.length === 0) return null;
  if (!(row.patternId === null || typeof row.patternId === "string")) return null;
  if (!isSeed(row.seed)) return null;
  if (!isDifficulty(row.difficulty)) return null;
  if (typeof row.prompt !== "string") return null;
  if (typeof row.answer !== "string") return null;
  if (typeof row.userAnswer !== "string") return null;
  if (typeof row.note !== "string") return null;
  if (typeof row.createdAt !== "number" || !Number.isFinite(row.createdAt)) return null;
  return {
    id: row.id,
    nodeId: row.nodeId,
    patternId: row.patternId,
    seed: row.seed,
    difficulty: row.difficulty,
    prompt: row.prompt,
    answer: row.answer,
    userAnswer: row.userAnswer,
    note: sanitizeFlagNote(row.note),
    createdAt: row.createdAt,
  };
}

/** SSR, missing storage, blocked storage, and corrupt JSON all return `[]`. */
export function readFlaggedProblems(
  storage?: FlaggedProblemsStorage | null,
): FlaggedProblemRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(DELTAMU_FLAGGED_PROBLEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const items: FlaggedProblemRecord[] = [];
    for (const row of parsed) {
      const clean = sanitizeFlaggedProblem(row);
      if (clean) items.push(clean);
    }
    return items;
  } catch {
    return [];
  }
}

export function writeFlaggedProblems(
  items: readonly FlaggedProblemRecord[],
  storage?: FlaggedProblemsStorage | null,
): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(DELTAMU_FLAGGED_PROBLEMS_KEY, JSON.stringify(items));
  } catch {
    // Private mode, quota, or blocked storage should not take the page down.
  }
}

function noteForUpsert(
  existing: FlaggedProblemRecord | undefined,
  incoming: string,
  overwriteNote: boolean | undefined,
): string {
  const note = sanitizeFlagNote(incoming);
  if (!existing || overwriteNote || note.length > 0) return note;
  if (existing.note.length > 0) return existing.note;
  return note;
}

/** Insert or replace by `id`, newest first, capped at 40. */
export function upsertFlaggedProblem(
  input: UpsertFlaggedProblemInput,
  storage?: FlaggedProblemsStorage | null,
): FlaggedProblemRecord[] {
  const store = resolveStorage(storage);
  const current = readFlaggedProblems(store);
  const existing = current.find((item) => item.id === input.id);
  const nextRecord: FlaggedProblemRecord = {
    id: input.id,
    nodeId: input.nodeId,
    patternId: input.patternId,
    seed: input.seed,
    difficulty: input.difficulty,
    prompt: input.prompt,
    answer: input.answer,
    userAnswer: input.userAnswer,
    note: noteForUpsert(existing, input.note, input.overwriteNote),
    createdAt: input.createdAt,
  };
  const next = [nextRecord, ...current.filter((item) => item.id !== input.id)].slice(
    0,
    MAX_FLAGGED_PROBLEMS,
  );
  writeFlaggedProblems(next, store);
  return next;
}

export function removeFlaggedProblem(
  id: string,
  storage?: FlaggedProblemsStorage | null,
): FlaggedProblemRecord[] {
  const store = resolveStorage(storage);
  const next = readFlaggedProblems(store).filter((item) => item.id !== id);
  writeFlaggedProblems(next, store);
  return next;
}

export function clearFlaggedProblems(
  storage?: FlaggedProblemsStorage | null,
): FlaggedProblemRecord[] {
  writeFlaggedProblems([], resolveStorage(storage));
  return [];
}

export function formatFlaggedProblemsJson(items: readonly FlaggedProblemRecord[]): string {
  return JSON.stringify(items, null, 2);
}
