"use server";

import { revalidatePath } from "next/cache";
import {
  persistLessonCompletion,
  persistLessonCursor,
  persistLessonStarted,
  type PersistResult,
} from "@/features/stem/persistence";
import type { DeskCursor } from "@/features/stem/desk/cursor";
import type { LessonCompletion } from "@/features/stem/desk/types";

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
    const result = await persistLessonCompletion(slug, completion);
    if (result.persisted) {
      // Refresh every surface that reads progress / review so the learner
      // never sees stale counts right after finishing a session.
      revalidatePath("/dashboard");
      revalidatePath("/plan");
      revalidatePath("/review");
      revalidatePath("/learn");
    }
    return result;
  } catch {
    return { persisted: false };
  }
}

/**
 * Server action invoked when the player mounts: mark the lesson "started" so
 * the dashboard's Resume CTA can point back at it. Best-effort + throw-free;
 * a completed lesson is never downgraded, and offline/anonymous it's a quiet
 * server-side no-op.
 */
export async function recordLessonStarted(slug: string): Promise<{ persisted: boolean }> {
  try {
    const result = await persistLessonStarted(slug);
    if (result.persisted) revalidatePath("/dashboard");
    return { persisted: result.persisted };
  } catch {
    return { persisted: false };
  }
}

/** Debounced by the player. Best-effort; never throws into the study loop. */
export async function recordLessonCursor(
  slug: string,
  cursor: DeskCursor | null,
): Promise<{ persisted: boolean }> {
  try {
    const result = await persistLessonCursor(slug, cursor);
    return { persisted: result.persisted };
  } catch {
    return { persisted: false };
  }
}
