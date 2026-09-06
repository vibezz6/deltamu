/**
 * Open-the-hour ritual state — Sitting 10 made mechanical.
 *
 * Day-keyed local checklist (open: goal / materials / phone away).
 * Resets next calendar day; day key is UTC-midnight based and pure so
 * tests never flake on timezones. No streaks, no XP — just the hour.
 */

const RITUAL_KEY = "prep_ritual";

export interface RitualState {
  day: string;
  open: [boolean, boolean, boolean];
  closed: boolean;
}

export function emptyRitual(day: string): RitualState {
  return { day, open: [false, false, false], closed: false };
}

/** Pure UTC day key: "2026-09-06". */
export function dayKeyFor(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function parseRitual(raw: unknown, todayKey: string): RitualState {
  if (!raw || typeof raw !== "object") return emptyRitual(todayKey);
  const rec = raw as Record<string, unknown>;
  if (rec.day !== todayKey) return emptyRitual(todayKey);
  const open = Array.isArray(rec.open) && rec.open.length === 3
    ? rec.open.map((v) => v === true)
    : [false, false, false];
  return {
    day: todayKey,
    open: [open[0]!, open[1]!, open[2]!],
    closed: rec.closed === true,
  };
}

export function readRitual(
  store: { getItem: (k: string) => string | null } | null,
  now: number = Date.now(),
): RitualState {
  const todayKey = dayKeyFor(now);
  if (!store) return emptyRitual(todayKey);
  try {
    return parseRitual(JSON.parse(store.getItem(RITUAL_KEY) ?? "null"), todayKey);
  } catch {
    return emptyRitual(todayKey);
  }
}

export function writeRitual(
  state: RitualState,
  store: { setItem: (k: string, v: string) => void } | null,
): RitualState {
  if (store) {
    try {
      store.setItem(RITUAL_KEY, JSON.stringify(state));
    } catch {
      /* quota / private mode */
    }
  }
  return state;
}

export function toggleOpenStep(
  state: RitualState,
  index: 0 | 1 | 2,
  store: Parameters<typeof writeRitual>[1],
): RitualState {
  const open = [...state.open] as [boolean, boolean, boolean];
  open[index] = !open[index];
  return writeRitual({ ...state, open }, store);
}

export function markClosed(
  state: RitualState,
  store: Parameters<typeof writeRitual>[1],
): RitualState {
  return writeRitual({ ...state, closed: true }, store);
}

export const OPEN_STEPS: ReadonlyArray<{ label: string }> = [
  { label: "Goal written in one line" },
  { label: "Paper + pen out" },
  { label: "Phone in the other room" },
];
