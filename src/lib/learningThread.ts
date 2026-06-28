// Learning Thread — a lightweight, persistent memory of the last session so the
// next one opens with continuity instead of a cold generic screen. A coach who
// remembers you. Returning is the strongest predictor of learning; continuity
// creates a narrative that pulls the learner back.

import { readJsonSafe, writeJson } from "@/lib/storageJson";

export const LEARNING_THREAD_KEY = "learnv2_learning_thread_v1";

export interface ThreadSnapshot {
  lessonId: string;
  lessonTitle: string;
  focus: "math" | "cs" | "science";
  accuracy: number; // 0–100
  topMistakeType: string | null;
  conceptsStrengthened: number; // running count across sessions
  at: number;
  lastTakeaway?: string; // optional: the learner's Lock-in reflection, carried forward
}

function isValid(v: unknown): v is ThreadSnapshot {
  if (!v || typeof v !== "object") return false;
  const t = v as Partial<ThreadSnapshot>;
  return (
    typeof t.lessonId === "string" &&
    typeof t.lessonTitle === "string" &&
    (t.focus === "math" || t.focus === "cs" || t.focus === "science") &&
    typeof t.accuracy === "number" &&
    typeof t.conceptsStrengthened === "number" &&
    typeof t.at === "number" &&
    (t.lastTakeaway === undefined || typeof t.lastTakeaway === "string")
  );
}

export function getThread(s: Storage = localStorage): ThreadSnapshot | null {
  return readJsonSafe<ThreadSnapshot | null>(s, LEARNING_THREAD_KEY, null, isValid);
}

export function saveThread(snap: Omit<ThreadSnapshot, "at"> & { at?: number }, s: Storage = localStorage): void {
  writeJson(s, LEARNING_THREAD_KEY, { ...snap, at: snap.at ?? Date.now() });
}

export function bumpConceptsStrengthened(by = 1, s: Storage = localStorage): void {
  const cur = getThread(s);
  if (!cur) return;
  saveThread({ ...cur, conceptsStrengthened: cur.conceptsStrengthened + by }, s);
}

/** The human greeting line shown on the commitment screen. */
export function threadGreeting(t: ThreadSnapshot | null): string {
  if (!t) return "First deep-work block. Set your intention and begin.";
  const mistakeBit = t.topMistakeType ? ` but slipped on ${t.topMistakeType} a few times` : "";
  const accBit = t.accuracy >= 85 ? "nailed" : t.accuracy >= 60 ? "made solid progress on" : "wrestled with";
  return `Last time you ${accBit} ${t.lessonTitle}${mistakeBit}.`;
}
