import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";

/**
 * Server-side, read-only content queries.
 *
 * These run against the SERVER Supabase client (anon key + the caller's session
 * cookies), so they only ever read what the content RLS policies expose
 * (`subjects`/`topics`/`lessons`/`problems` are world-readable). Callers must
 * guard with {@link isSupabaseConfigured} before invoking — `createClient`
 * throws when Supabase is not connected.
 *
 * The shapes below are derived from the hand-written `Database` type, so a
 * schema change surfaces here at compile time.
 */

export type Subject = Tables<"subjects">;
export type Topic = Tables<"topics">;
export type Lesson = Tables<"lessons">;
export type Problem = Tables<"problems">;

/** A lesson as it appears in a listing — the heavy `content` blob is omitted. */
export type LessonListItem = Pick<
  Lesson,
  | "id"
  | "topic_id"
  | "slug"
  | "title"
  | "summary"
  | "difficulty"
  | "est_minutes"
  | "sort_order"
  | "is_published"
>;

/** A topic with its ordered, published lessons attached. */
export type TopicWithLessons = Topic & { lessons: LessonListItem[] };

/** A single lesson with its ordered problems attached. */
export type LessonWithProblems = Lesson & { problems: Problem[] };

const LESSON_LIST_COLUMNS =
  "id, topic_id, slug, title, summary, difficulty, est_minutes, sort_order, is_published";

/**
 * Active subjects, in display order. Only `is_active` subjects are returned, so
 * an inactive subject (e.g. a future CS track) never leaks into the UI.
 */
export async function listSubjects(): Promise<Subject[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subjects")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("title", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

/**
 * Topics for one active subject (by slug), each with its ordered, *published*
 * lessons. Topics are returned even when they have no published lessons yet
 * (empty `lessons` array). Returns `[]` when the subject is missing or inactive.
 */
export async function listTopicsWithLessons(
  subjectSlug: string,
): Promise<TopicWithLessons[]> {
  const supabase = await createClient();

  const { data: subject, error: subjectError } = await supabase
    .from("subjects")
    .select("id")
    .eq("slug", subjectSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (subjectError) throw subjectError;
  if (!subject) return [];

  const { data, error } = await supabase
    .from("topics")
    .select(`*, lessons (${LESSON_LIST_COLUMNS})`)
    .eq("subject_id", subject.id)
    .eq("lessons.is_published", true)
    .order("sort_order", { ascending: true })
    .order("sort_order", { ascending: true, referencedTable: "lessons" });

  if (error) throw error;
  return (data ?? []) as TopicWithLessons[];
}

/**
 * A single published lesson by its (globally unique) slug, with its ordered
 * problems. Returns `null` when no published lesson matches — the page layer
 * turns that into a 404.
 */
export async function getLessonBySlug(
  slug: string,
): Promise<LessonWithProblems | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lessons")
    .select("*, problems (*)")
    .eq("slug", slug)
    .eq("is_published", true)
    .order("sort_order", { ascending: true, referencedTable: "problems" })
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return data as LessonWithProblems;
}
