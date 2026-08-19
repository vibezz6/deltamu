import type { CursorStore } from "@/features/stem/desk/cursor";

/** localStorage key for unsigned / this-device progress. */
export const LOCAL_PROGRESS_KEY = "simplework_local_progress";

/** Cookie the dashboard server can read (same payload as localStorage). */
export const LOCAL_PROGRESS_COOKIE = "simplework_progress";

export interface LocalProgress {
  v: 1;
  completed: string[];
  lastSlug: string | null;
}

export function emptyProgress(): LocalProgress {
  return { v: 1, completed: [], lastSlug: null };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function uniqueSlugs(slugs: unknown): string[] {
  if (!Array.isArray(slugs)) return [];
  const out: string[] = [];
  for (const slug of slugs) {
    if (typeof slug !== "string" || !slug || out.includes(slug)) continue;
    out.push(slug);
  }
  return out;
}

/** Normalize JSON from localStorage or a cookie value. */
export function parseLocalProgress(raw: unknown): LocalProgress | null {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("1|")) return parsePipe(trimmed);
    try {
      return parseLocalProgress(JSON.parse(trimmed));
    } catch {
      return parsePipe(trimmed);
    }
  }
  const rec = asRecord(raw);
  if (!rec || rec.v !== 1) return null;
  const last = rec.lastSlug;
  return {
    v: 1,
    completed: uniqueSlugs(rec.completed),
    lastSlug: typeof last === "string" && last ? last : null,
  };
}

function parsePipe(value: string): LocalProgress | null {
  const parts = value.split("|");
  if (parts[0] !== "1" || parts.length < 3) return null;
  const lastSlug = parts[1] || null;
  const completed = parts[2] ? parts[2].split(",").filter(Boolean) : [];
  return { v: 1, lastSlug, completed: uniqueSlugs(completed) };
}

/** Compact cookie-safe encoding. Slugs are kebab-case (no `|` or `,`). */
export function serializeLocalProgress(progress: LocalProgress): string {
  return `1|${progress.lastSlug ?? ""}|${progress.completed.join(",")}`;
}

function defaultStore(): CursorStore | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function writeCookie(progress: LocalProgress): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${LOCAL_PROGRESS_COOKIE}=${serializeLocalProgress(progress)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    /* private mode */
  }
}

export function readLocalProgress(store: CursorStore | null = defaultStore()): LocalProgress {
  if (!store) return emptyProgress();
  const raw = store.getItem(LOCAL_PROGRESS_KEY);
  if (!raw) return emptyProgress();
  try {
    return parseLocalProgress(JSON.parse(raw)) ?? emptyProgress();
  } catch {
    return parseLocalProgress(raw) ?? emptyProgress();
  }
}

export function writeLocalProgress(
  progress: LocalProgress,
  store: CursorStore | null = defaultStore(),
): LocalProgress {
  if (store) {
    try {
      store.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      /* quota / private mode */
    }
  }
  writeCookie(progress);
  return progress;
}

export function markLocalStarted(
  slug: string,
  store: CursorStore | null = defaultStore(),
): LocalProgress {
  const current = readLocalProgress(store);
  return writeLocalProgress({ ...current, lastSlug: slug }, store);
}

export function markLocalCompleted(
  slug: string,
  store: CursorStore | null = defaultStore(),
): LocalProgress {
  const current = readLocalProgress(store);
  const completed = current.completed.includes(slug)
    ? current.completed
    : [...current.completed, slug];
  return writeLocalProgress({ v: 1, completed, lastSlug: slug }, store);
}
