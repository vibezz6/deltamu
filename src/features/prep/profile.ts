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
  /** Display/ritual only — sitting length preference, never gamified. */
  sittingMinutes: 45 | 60;
}

export const DEFAULT_NAME = "vibezz";
export const DEFAULT_SITTING_MINUTES: PrepProfile["sittingMinutes"] = 60;

export function emptyProfile(): PrepProfile {
  return { v: 1, name: DEFAULT_NAME, sittingMinutes: DEFAULT_SITTING_MINUTES };
}

export function parseProfile(raw: unknown): PrepProfile | null {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      return parseProfile(JSON.parse(trimmed));
    } catch {
      return { v: 1, name: trimmed.slice(0, 40), sittingMinutes: DEFAULT_SITTING_MINUTES };
    }
  }
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (rec.v !== 1) return null;
  if (typeof rec.name !== "string" || !rec.name.trim()) return null;
  const minutes = rec.sittingMinutes === 45 ? 45 : DEFAULT_SITTING_MINUTES;
  return { v: 1, name: rec.name.trim().slice(0, 40), sittingMinutes: minutes };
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
  sittingMinutes: PrepProfile["sittingMinutes"] = DEFAULT_SITTING_MINUTES,
): PrepProfile {
  const profile: PrepProfile = {
    v: 1,
    name: name.trim().slice(0, 40) || DEFAULT_NAME,
    sittingMinutes,
  };
  if (store) {
    try {
      const existing = parseProfile(store.getItem(PROFILE_KEY));
      if (existing && !name.trim()) {
        // Name-only blank update keeps the stored name and minutes.
        profile.name = existing.name;
        profile.sittingMinutes = existing.sittingMinutes;
      } else if (existing && sittingMinutes === DEFAULT_SITTING_MINUTES && existing.sittingMinutes !== DEFAULT_SITTING_MINUTES) {
        profile.sittingMinutes = existing.sittingMinutes;
      }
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
