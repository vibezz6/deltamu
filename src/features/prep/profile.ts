import type { CursorStore } from "@/features/stem/desk/cursor";

/**
 * Local Prep profile — one learner on this device. Name only; no account.
 * localStorage first, cookie mirror so server pages can greet by name.
 */
export const PROFILE_KEY = "prep_profile";
export const PROFILE_COOKIE = "prep_profile";

export interface PrepProfile {
  v: 1;
  name: string;
}

export const DEFAULT_NAME = "vibezz";

export function emptyProfile(): PrepProfile {
  return { v: 1, name: DEFAULT_NAME };
}

export function parseProfile(raw: unknown): PrepProfile | null {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      return parseProfile(JSON.parse(trimmed));
    } catch {
      return { v: 1, name: trimmed.slice(0, 40) };
    }
  }
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (rec.v !== 1) return null;
  if (typeof rec.name !== "string" || !rec.name.trim()) return null;
  return { v: 1, name: rec.name.trim().slice(0, 40) };
}

function defaultStore(): CursorStore | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readProfile(store: CursorStore | null = defaultStore()): PrepProfile {
  if (!store) return emptyProfile();
  try {
    const parsed = parseProfile(store.getItem(PROFILE_KEY));
    if (parsed) return parsed;
  } catch {
    /* fall through */
  }
  return emptyProfile();
}

export function writeProfile(
  name: string,
  store: CursorStore | null = defaultStore(),
): PrepProfile {
  const profile: PrepProfile = {
    v: 1,
    name: name.trim().slice(0, 40) || DEFAULT_NAME,
  };
  if (store) {
    try {
      store.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      /* quota / private mode */
    }
  }
  if (typeof document !== "undefined") {
    try {
      document.cookie = `${PROFILE_COOKIE}=${encodeURIComponent(profile.name)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {
      /* private mode */
    }
  }
  return profile;
}
