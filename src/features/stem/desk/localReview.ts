import { nextSchedule, nextScheduleAfterMiss } from "@/features/stem/srs";
import type { LessonCompletion } from "@/features/stem/desk/types";
import type { PureLesson } from "@/features/stem/sampleLessons";
import type { CursorStore } from "@/features/stem/desk/cursor";

/** localStorage key for unsigned / this-device review items. */
export const LOCAL_REVIEW_KEY = "simplework_local_review";

/** Cookie the review page and dashboard can read. */
export const LOCAL_REVIEW_COOKIE = "simplework_review";

const COOKIE_BUDGET = 3500;

export interface LocalReviewItem {
  id: string;
  slug: string;
  lessonTitle: string;
  prompt: string;
  choices: string[];
  correct: number;
  explain: string;
  dueAt: number;
  streak: number;
  intervalDays: number;
}

export interface LocalReviewQueue {
  v: 1;
  items: LocalReviewItem[];
}

export function emptyReviewQueue(): LocalReviewQueue {
  return { v: 1, items: [] };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function parseItem(raw: unknown): LocalReviewItem | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  if (typeof rec.id !== "string" || !rec.id) return null;
  if (typeof rec.slug !== "string" || !rec.slug) return null;
  if (typeof rec.prompt !== "string" || !rec.prompt) return null;
  const choices = asStringArray(rec.choices);
  if (choices.length < 2) return null;
  if (typeof rec.correct !== "number") return null;
  if (typeof rec.dueAt !== "number") return null;
  return {
    id: rec.id,
    slug: rec.slug,
    lessonTitle: typeof rec.lessonTitle === "string" ? rec.lessonTitle : "",
    prompt: rec.prompt,
    choices,
    correct: rec.correct,
    explain: typeof rec.explain === "string" ? rec.explain : "",
    dueAt: rec.dueAt,
    streak: typeof rec.streak === "number" ? rec.streak : 0,
    intervalDays: typeof rec.intervalDays === "number" ? rec.intervalDays : 1,
  };
}

/** Normalize JSON from localStorage or a cookie value. */
export function parseLocalReview(raw: unknown): LocalReviewQueue | null {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      return parseLocalReview(JSON.parse(trimmed));
    } catch {
      try {
        return parseLocalReview(JSON.parse(decodeURIComponent(trimmed)));
      } catch {
        return null;
      }
    }
  }
  const rec = asRecord(raw);
  if (!rec || rec.v !== 1) return null;
  const items = Array.isArray(rec.items)
    ? rec.items.map(parseItem).filter((item): item is LocalReviewItem => item !== null)
    : [];
  return { v: 1, items };
}

export function serializeLocalReview(queue: LocalReviewQueue): string {
  return encodeURIComponent(JSON.stringify(queue));
}

export function dueLocalReviews(
  queue: LocalReviewQueue,
  now: number = Date.now(),
): LocalReviewItem[] {
  return queue.items.filter((item) => item.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}

/** Continue door: only due items in this subject. Clean start = math. */
export function dueLocalReviewsInSubject(
  queue: LocalReviewQueue,
  lastSlug: string | null | undefined,
  now: number = Date.now(),
  subjectOf: (slug: string) => "math" | "english" | null = () => null,
): LocalReviewItem[] {
  const subject = (lastSlug && subjectOf(lastSlug)) || "math";
  return dueLocalReviews(queue, now).filter((item) => (subjectOf(item.slug) ?? "math") === subject);
}

function defaultStore(): CursorStore | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function writeCookie(queue: LocalReviewQueue): void {
  if (typeof document === "undefined") return;
  try {
    const encoded = serializeLocalReview(queue);
    if (encoded.length > COOKIE_BUDGET) return;
    document.cookie = `${LOCAL_REVIEW_COOKIE}=${encoded}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    /* private mode */
  }
}

function readReviewCookie(): LocalReviewQueue {
  if (typeof document === "undefined") return emptyReviewQueue();
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LOCAL_REVIEW_COOKIE}=([^;]*)`));
  if (!match?.[1]) return emptyReviewQueue();
  return parseLocalReview(match[1]) ?? emptyReviewQueue();
}

export function readLocalReview(store: CursorStore | null = defaultStore()): LocalReviewQueue {
  if (store) {
    const raw = store.getItem(LOCAL_REVIEW_KEY);
    if (raw) {
      const parsed = parseLocalReview(raw);
      if (parsed && parsed.items.length > 0) return parsed;
    }
  }
  return readReviewCookie();
}

export function writeLocalReview(
  queue: LocalReviewQueue,
  store: CursorStore | null = defaultStore(),
): LocalReviewQueue {
  if (store) {
    try {
      store.setItem(LOCAL_REVIEW_KEY, JSON.stringify(queue));
    } catch {
      /* quota / private mode */
    }
  }
  writeCookie(queue);
  return queue;
}

function missId(slug: string, proveItIndex: number): string {
  return `${slug}#${proveItIndex}`;
}

/**
 * On lesson finish, persist each missed check as due now. A later review
 * verdict is what calls {@link nextSchedule}.
 */
export function recordLocalMisses(
  lesson: PureLesson,
  completion: LessonCompletion,
  store: CursorStore | null = defaultStore(),
  now: number = Date.now(),
): LocalReviewQueue {
  const current = readLocalReview(store);
  let items = current.items.slice();

  for (const attempt of completion.attempts) {
    if (attempt.isCorrect) continue;
    const quiz = lesson.quiz[attempt.proveItIndex];
    if (!quiz || quiz.options.length < 2) continue;
    const id = missId(lesson.slug, attempt.proveItIndex);
    const understood = attempt.understood === true;
    const schedule = understood
      ? nextScheduleAfterMiss(0, true, now)
      : { dueAt: now, streak: 0, intervalDays: 1 };
    const next: LocalReviewItem = {
      id,
      slug: lesson.slug,
      lessonTitle: lesson.title,
      prompt: quiz.q,
      choices: quiz.options.slice(),
      correct: quiz.correct,
      explain: quiz.explain,
      dueAt: schedule.dueAt,
      streak: schedule.streak,
      intervalDays: schedule.intervalDays,
    };
    items = items.filter((item) => item.id !== id);
    items.push(next);
  }

  return writeLocalReview({ v: 1, items }, store);
}

/** Apply a review verdict and reschedule (or drop) the item via nextSchedule. */
export function recordLocalVerdict(
  id: string,
  understood: boolean,
  store: CursorStore | null = defaultStore(),
  now: number = Date.now(),
): LocalReviewQueue {
  const current = readLocalReview(store);
  const existing = current.items.find((item) => item.id === id);
  if (!existing) return current;

  const schedule = nextSchedule(existing.streak, understood, now);
  const items = schedule.mastered
    ? current.items.filter((item) => item.id !== id)
    : current.items.map((item) =>
        item.id === id
          ? {
              ...item,
              dueAt: schedule.dueAt,
              streak: schedule.streak,
              intervalDays: schedule.intervalDays,
            }
          : item,
      );

  return writeLocalReview({ v: 1, items }, store);
}
