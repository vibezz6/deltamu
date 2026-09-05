import type { CursorStore } from "@/features/stem/desk/cursor";

/**
 * Manual backup for the personal local app: dump every Prep + study key
 * (progress, cursors, review, notebook, pins, profile) to one JSON file,
 * and restore it on another browser. No backend involved.
 */

const KEY_PREFIXES = ["prep_", "simplework_"];

/** Keys we always sweep when the store cannot be enumerated (tests, fakes). */
const KNOWN_KEYS = [
  "prep_profile",
  "prep_notebook",
  "prep_pins",
  "simplework_local_progress",
  "simplework_local_review",
];

function enumerableKeys(store: CursorStore): string[] | null {
  const candidate = store as CursorStore & {
    length?: unknown;
    key?: unknown;
  };
  if (typeof candidate.length !== "number" || typeof candidate.key !== "function") {
    return null;
  }
  const keys: string[] = [];
  try {
    for (let i = 0; i < candidate.length; i++) {
      const key = (candidate.key as (index: number) => string | null)(i);
      if (key) keys.push(key);
    }
  } catch {
    return null;
  }
  return keys;
}

export interface BackupDoc {
  v: 1 | 2;
  exportedAt: number;
  localStorage: Record<string, string>;
  cookies: Record<string, string>;
}

export function collectBackup(
  store: CursorStore | null,
  cookieReader: () => Record<string, string>,
): BackupDoc {
  const localStorage: Record<string, string> = {};
  if (store) {
    try {
      const keys = enumerableKeys(store) ?? KNOWN_KEYS;
      for (const key of keys) {
        if (!KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
        const value = store.getItem(key);
        if (value !== null) localStorage[key] = value;
      }
    } catch {
      /* private mode */
    }
  }
  const all = cookieReader();
  const cookies: Record<string, string> = {};
  for (const [key, value] of Object.entries(all)) {
    if (KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) cookies[key] = value;
  }
  return { v: 2, exportedAt: Date.now(), localStorage, cookies };
}

export function parseBackup(raw: unknown): BackupDoc | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (rec.v !== 1 && rec.v !== 2) return null;
  if (!rec.localStorage || typeof rec.localStorage !== "object") return null;
  if (!rec.cookies || typeof rec.cookies !== "object") return null;
  return rec as unknown as BackupDoc;
}

export function applyBackup(
  doc: BackupDoc,
  store: CursorStore | null,
  cookieWriter: (name: string, value: string) => void,
): void {
  if (store) {
    try {
      for (const [key, value] of Object.entries(doc.localStorage)) {
        if (!KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
        store.setItem(key, value);
      }
    } catch {
      /* quota / private mode */
    }
  }
  for (const [key, value] of Object.entries(doc.cookies)) {
    if (!KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
    try {
      cookieWriter(key, value);
    } catch {
      /* private mode */
    }
  }
}
