import type { PracticeItem } from "@/features/stem/sampleLessons";

export const CURSOR_VERSION = 1 as const;

export interface DeskCursor {
  v: typeof CURSOR_VERSION;
  slug: string;
  index: number;
  closed: boolean;
  revealed: Record<string, boolean>;
  selected: Record<string, number>;
  verdicts: Record<string, "ok" | "miss">;
  extraReps: PracticeItem[];
}

export function cursorKey(slug: string): string {
  return `simplework_desk_cursor_${slug}`;
}

export interface CursorStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStore(): CursorStore | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asStringRecord<T>(value: unknown, map: (v: unknown) => T | undefined): Record<string, T> {
  const rec = asRecord(value);
  if (!rec) return {};
  const out: Record<string, T> = {};
  for (const [key, raw] of Object.entries(rec)) {
    const mapped = map(raw);
    if (mapped !== undefined) out[key] = mapped;
  }
  return out;
}

/** Normalize a JSON blob from localStorage or user_progress.cursor. */
export function parseCursor(raw: unknown, slug: string): DeskCursor | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  if (rec.v !== CURSOR_VERSION) return null;
  if (rec.slug !== slug) return null;
  if (typeof rec.index !== "number" || !Number.isFinite(rec.index)) return null;
  return {
    v: CURSOR_VERSION,
    slug,
    index: rec.index,
    closed: Boolean(rec.closed),
    revealed: asStringRecord(rec.revealed, (v) => (v === true ? true : undefined)),
    selected: asStringRecord(rec.selected, (v) => (typeof v === "number" ? v : undefined)),
    verdicts: asStringRecord(rec.verdicts, (v) => (v === "ok" || v === "miss" ? v : undefined)),
    extraReps: Array.isArray(rec.extraReps) ? rec.extraReps : [],
  };
}

/** Pick the cursor that is further through the lesson. */
export function preferCursor(a: DeskCursor | null, b: DeskCursor | null): DeskCursor | null {
  if (!a) return b;
  if (!b) return a;
  if (a.index !== b.index) return a.index > b.index ? a : b;
  const ar = Object.keys(a.revealed).length;
  const br = Object.keys(b.revealed).length;
  return ar >= br ? a : b;
}

export function readCursor(slug: string, store: CursorStore | null = defaultStore()): DeskCursor | null {
  if (!store) return null;
  const raw = store.getItem(cursorKey(slug));
  if (!raw) return null;
  try {
    return parseCursor(JSON.parse(raw), slug);
  } catch {
    return null;
  }
}

export function writeCursor(cursor: DeskCursor, store: CursorStore | null = defaultStore()): void {
  if (!store) return;
  try {
    store.setItem(cursorKey(cursor.slug), JSON.stringify(cursor));
  } catch {
    /* quota / private mode — resume just won't persist */
  }
}

export function clearCursor(slug: string, store: CursorStore | null = defaultStore()): void {
  if (!store) return;
  try {
    store.removeItem(cursorKey(slug));
  } catch {
    /* ignore */
  }
}
