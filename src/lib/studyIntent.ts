import { includeCollege, includeSat } from "@/lib/buildFeatures";

export const STUDY_INTENT_STORAGE_KEY = "learnv2_study_intent_v1";

/** Fired when study intent localStorage changes (same tab). */
export const STUDY_INTENT_UPDATED_EVENT = "learnv2-study-intent-updated";

export function notifyStudyIntentUpdated(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(STUDY_INTENT_UPDATED_EVENT));
}

export type StudyIntentFocus = "default" | "sat" | "college" | "catch_up";

export interface StudyIntentState {
  focus: StudyIntentFocus;
  setAt: number;
}

function todayUtc(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function loadStudyIntent(storage: Storage = localStorage): StudyIntentState {
  try {
    const raw = storage.getItem(STUDY_INTENT_STORAGE_KEY);
    if (!raw) return { focus: "default", setAt: 0 };
    const parsed = JSON.parse(raw) as Partial<StudyIntentState & { date?: string }>;
    if (parsed.date && parsed.date !== todayUtc()) {
      return { focus: "default", setAt: 0 };
    }
    const focus = parsed.focus;
    if (focus === "sat" || focus === "college" || focus === "catch_up" || focus === "default") {
      const state = {
        focus,
        setAt: typeof parsed.setAt === "number" ? parsed.setAt : Date.now(),
      };
      if ((focus === "sat" && !includeSat) || (focus === "college" && !includeCollege)) {
        return { focus: "default", setAt: 0 };
      }
      return state;
    }
  } catch {
    // ignore
  }
  return { focus: "default", setAt: 0 };
}

export function setStudyIntent(focus: StudyIntentFocus, storage: Storage = localStorage): void {
  if ((focus === "sat" && !includeSat) || (focus === "college" && !includeCollege)) {
    focus = "default";
  }
  const state: StudyIntentState & { date: string } = {
    focus,
    setAt: Date.now(),
    date: todayUtc(),
  };
  try {
    storage.setItem(STUDY_INTENT_STORAGE_KEY, JSON.stringify(state));
    notifyStudyIntentUpdated();
  } catch {
    // quota
  }
}

export const STUDY_INTENT_LABELS: Record<StudyIntentFocus, string> = {
  default: "Balanced",
  sat: "SAT focus",
  college: "College deadlines",
  catch_up: "Catch up",
};

export function getStudyIntentSubtitle(focus: StudyIntentFocus): string | null {
  switch (focus) {
    case "sat":
      return "Today’s plan favors SAT prep and mistake retargeting.";
    case "college":
      return "Today’s plan favors checklist and essay deadlines.";
    case "catch_up":
      return "Today’s plan favors finishing in-progress lessons.";
    default:
      return null;
  }
}
