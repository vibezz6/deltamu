import { nextUnfinishedLesson } from "@/lib/plan/nextLesson";
import type { ContinueTarget } from "./types";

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
export function resolveContinue(
  rows: ProgressRow[],
  lessons: Map<string, LessonMeta>,
  catalog: CatalogLesson[],
): ContinueTarget {
  const inProgress = rows
    .filter((row) => row.status === "started" && lessons.has(row.lesson_id))
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));

  const resume = inProgress[0];
  if (resume) {
    const meta = lessons.get(resume.lesson_id)!;
    return {
      href: `/learn/${meta.slug}`,
      label: meta.title,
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
        label: next.title,
        context: "Next in your plan",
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
    return {
      href: `/learn/${next.slug}`,
      label: next.title,
      context: "Begin with the basics",
      kind: "start",
    };
  }
  return {
    href: "/learn",
    label: "Start your first lesson",
    context: "Begin with the basics",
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
  const completed = new Set(progress.completed);
  const last = playable.find((lesson) => lesson.slug === progress.lastSlug);
  if (last && !completed.has(last.slug)) {
    return {
      href: `/learn/${last.slug}`,
      label: last.title,
      context: "Pick up where you left off",
      kind: "resume",
    };
  }

  const next = nextUnfinishedLesson(playable, completed);
  if (next && completed.size > 0) {
    return {
      href: `/learn/${next.slug}`,
      label: next.title,
      context: "Next in your plan",
      kind: "next",
    };
  }
  if (next) {
    return {
      href: `/learn/${next.slug}`,
      label: next.title,
      context: "Begin with the basics",
      kind: "start",
    };
  }
  return {
    href: "/learn",
    label: "Browse lessons",
    context: "Samples done",
    kind: "next",
  };
}
