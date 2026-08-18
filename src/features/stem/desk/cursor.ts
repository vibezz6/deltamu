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

export function readCursor(slug: string, store: CursorStore | null = defaultStore()): DeskCursor | null {
  if (!store) return null;
  const raw = store.getItem(cursorKey(slug));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DeskCursor;
    if (parsed?.v !== CURSOR_VERSION || parsed.slug !== slug) return null;
    if (typeof parsed.index !== "number") return null;
    return {
      v: CURSOR_VERSION,
      slug,
      index: parsed.index,
      closed: Boolean(parsed.closed),
      revealed: parsed.revealed ?? {},
      selected: parsed.selected ?? {},
      verdicts: parsed.verdicts ?? {},
      extraReps: Array.isArray(parsed.extraReps) ? parsed.extraReps : [],
    };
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
