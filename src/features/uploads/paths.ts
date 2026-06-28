import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

/**
 * Storage key convention + lesson-folder resolution for work uploads.
 *
 * Every object lives at:
 *
 *     {user_id}/{lessonFolder}/{uuid}.{ext}
 *
 * where `lessonFolder` is the lesson's DB id when the slug resolves to a
 * published lesson (the literal `{user_id}/{lesson_id}/{uuid}` convention), and
 * falls back to the (sanitised) slug for bundled-only lessons that aren't seeded
 * yet. The top-level `{user_id}/` segment is what the storage RLS policies in
 * 0003_storage.sql enforce ownership on, so the bucket is private per-owner no
 * matter what the second segment is.
 */

/** Name of the PRIVATE bucket (see migration 0003_storage.sql). */
export const WORK_BUCKET = "work-uploads";

/** Signed URLs are deliberately short-lived — long enough to render, no more. */
export const SIGNED_URL_TTL_SECONDS = 60;

/** Lower-case, slash-free, filesystem-safe segment for a storage folder. */
export function sanitizeSegment(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned.length > 0 ? cleaned : "lesson";
}

/** Build the per-user, per-lesson folder prefix (no trailing slash). */
export function lessonPrefix(userId: string, lessonFolder: string): string {
  return `${userId}/${lessonFolder}`;
}

/** Build a full object key for a freshly chosen file. */
export function buildStoragePath(
  userId: string,
  lessonFolder: string,
  uuid: string,
  ext: string,
): string {
  return `${lessonPrefix(userId, lessonFolder)}/${uuid}.${ext}`;
}

export interface ResolvedLesson {
  /** Folder segment used in the storage key (DB id, else sanitised slug). */
  folder: string;
  /** The DB lesson id when the slug maps to a published lesson, else null. */
  lessonId: string | null;
}

/**
 * Resolve a lesson slug to its storage folder + DB id, using whichever Supabase
 * client the caller already holds (browser client for the uploader, server
 * client for the gallery action) so both sides agree on the same folder.
 *
 * `lessons` is world-readable content, so this read is safe under RLS for any
 * authenticated session. A miss (unseeded bundled lesson) falls back to the slug.
 */
export async function resolveLessonFolder(
  supabase: SupabaseClient<Database>,
  slug: string,
): Promise<ResolvedLesson> {
  const { data } = await supabase
    .from("lessons")
    .select("id")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  const lessonId = data?.id ?? null;
  return { folder: lessonId ?? sanitizeSegment(slug), lessonId };
}
