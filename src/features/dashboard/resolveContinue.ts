import { shortEnglishTitle } from "@/features/stem/desk/bilingual";
import { nextUnfinishedLesson } from "@/lib/plan/nextLesson";
import { SIZE_THE_BOOK_SLUGS, sliceCatalogForContinue, subjectForLessonSlug } from "@/lib/plan/topics";
import type { ContinueTarget } from "./types";

function continueLabel(slug: string, title: string): string {
  return subjectForLessonSlug(slug) === "english" ? shortEnglishTitle(title) : title;
}

export interface ProgressRow {
  lesson_id: string;
  status: string;
  time_spent_seconds: number | null;
  updated_at: string | null;
}

export interface LessonMeta {
  slug: string;
  title: string;
  topicId: string | null;
}

export interface CatalogLesson {
  id: string;
  slug: string;
  title: string;
}

/**
 * Choose the prominent "Continue" target from the owner's progress:
 *   - the most-recently-touched in-progress lesson → "Resume" that lesson
 *   - else, if anything is finished                → "Continue" the next lesson
 *   - else (a clean slate)                         → "Start" the first lesson
 */
function lastProgressSlug(
  rows: ProgressRow[],
  lessons: Map<string, LessonMeta>,
): string | null {
  const sorted = [...rows].sort((a, b) =>
    (b.updated_at ?? "").localeCompare(a.updated_at ?? ""),
  );
  const top = sorted[0];
  return top ? (lessons.get(top.lesson_id)?.slug ?? null) : null;
}

export function resolveContinue(
  rows: ProgressRow[],
  lessons: Map<string, LessonMeta>,
  catalog: CatalogLesson[],
): ContinueTarget {
  catalog = sliceCatalogForContinue(catalog, lastProgressSlug(rows, lessons));
  const inProgress = rows
    .filter((row) => row.status === "started" && lessons.has(row.lesson_id))
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));

  const resume = inProgress[0];
  if (resume) {
    const meta = lessons.get(resume.lesson_id)!;
    return {
      href: `/learn/${meta.slug}`,
      label: continueLabel(meta.slug, meta.title),
      context: "Pick up where you left off",
      kind: "resume",
    };
  }

  const completedSlugs = new Set(
    rows
      .filter((row) => row.status === "completed")
      .map((row) => lessons.get(row.lesson_id)?.slug)
      .filter((slug): slug is string => Boolean(slug)),
  );
  const next = nextUnfinishedLesson(catalog, completedSlugs);

  if (rows.some((row) => row.status === "completed")) {
    if (next) {
      return {
        href: `/learn/${next.slug}`,
        label: continueLabel(next.slug, next.title),
        context: "Next up",
        kind: "next",
      };
    }
    return {
      href: "/learn",
      label: "Choose your next lesson",
      context: "From your lessons",
      kind: "next",
    };
  }

  if (next) {
    const onTrack = (SIZE_THE_BOOK_SLUGS as readonly string[]).includes(next.slug);
    return {
      href: `/learn/${next.slug}`,
      label: continueLabel(next.slug, next.title),
      context: onTrack ? "Size the book" : "Begin with the basics",
      kind: "start",
    };
  }
  return {
    href: "/learn",
    label: "Start your first sitting",
    context: "Size the book",
    kind: "start",
  };
}

/**
 * Continue target from this-device progress (unsigned / preview). Same
 * resume → next-unfinished → start shape as {@link resolveContinue}.
 */
export function resolveLocalContinue(
  playable: { slug: string; title: string }[],
  progress: { completed: readonly string[]; lastSlug: string | null },
): ContinueTarget {
  playable = sliceCatalogForContinue(playable, progress.lastSlug);
  const completed = new Set(progress.completed);
  const last = playable.find((lesson) => lesson.slug === progress.lastSlug);
  if (last && !completed.has(last.slug)) {
    return {
      href: `/learn/${last.slug}`,
      label: continueLabel(last.slug, last.title),
      context: "Pick up where you left off",
      kind: "resume",
    };
  }

  const next = nextUnfinishedLesson(playable, completed);
  if (next && completed.size > 0) {
    return {
      href: `/learn/${next.slug}`,
      label: continueLabel(next.slug, next.title),
      context: "Next up",
      kind: "next",
    };
  }
  if (next) {
    const onTrack = (SIZE_THE_BOOK_SLUGS as readonly string[]).includes(next.slug);
    return {
      href: `/learn/${next.slug}`,
      label: continueLabel(next.slug, next.title),
      context: completed.size > 0 ? "Next up" : onTrack ? "Size the book" : "Begin with the basics",
      kind: "start",
    };
  }
  return {
    href: "/learn",
    label: "Browse sittings",
    context: "Samples done",
    kind: "next",
  };
}

/** Due review wins the one Continue door. Zero due leaves the lesson target. */
export function preferDueReview(
  dueCount: number,
  lesson: ContinueTarget | null,
): ContinueTarget | null {
  if (dueCount <= 0) return lesson;
  return {
    href: "/review",
    label: dueCount === 1 ? "1 thing to revisit" : `${dueCount} things to revisit`,
    context: "Due now",
    kind: "review",
  };
}
