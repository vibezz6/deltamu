"use server";

import { persistLessonCompletion, type PersistResult } from "@/features/stem/persistence";
import type { LessonCompletion } from "@/features/stem/useLessonMachine";

/**
 * Server action invoked by the lesson player when a session is completed.
 *
 * It delegates to the server-only persistence layer, which is a safe no-op when
 * Supabase is unconfigured or there is no signed-in user. Errors are swallowed
 * into a result object so a persistence failure can never break the (offline-
 * capable) completion loop. The service-role key is never used; all writes go
 * through the caller's session under owner-only RLS.
 */
export async function recordLessonCompletion(
  slug: string,
  completion: LessonCompletion,
): Promise<PersistResult> {
  try {
    return await persistLessonCompletion(slug, completion);
  } catch {
    return { persisted: false };
  }
}
