"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  WORK_BUCKET,
  SIGNED_URL_TTL_SECONDS,
  lessonPrefix,
  resolveLessonFolder,
} from "@/features/uploads/paths";

/**
 * Server action layer for the private "show your work" gallery.
 *
 * Both actions run on the SERVER Supabase client (anon key + the caller's
 * session cookies), so every read/delete is constrained by the owner-only RLS
 * policies (`auth.uid() = user_id` on `public.uploads`, and the own-prefix
 * policies on `storage.objects`). The service-role key is never touched here.
 *
 * Plug-in-ready: when Supabase is unconfigured, or there's no signed-in user,
 * both actions are safe no-ops — `listLessonUploads` returns an empty,
 * unconfigured snapshot and `deleteUpload` reports `ok: false` without throwing.
 */

export interface UploadView {
  /** Full storage object key — the delete handle. */
  path: string;
  /** Short-lived signed URL for the thumbnail (never a public URL). */
  signedUrl: string;
  /** ISO timestamp from storage metadata, for "newest first" ordering. */
  createdAt: string | null;
  /** Byte size from storage metadata, when available. */
  sizeBytes: number | null;
}

export interface LessonUploadsResult {
  configured: boolean;
  signedIn: boolean;
  items: UploadView[];
}

const EMPTY: LessonUploadsResult = { configured: false, signedIn: false, items: [] };

/**
 * List the owner's uploads for one lesson as short-lived SIGNED URLs, newest
 * first. Reads straight from storage under the owner's `{user_id}/{folder}/`
 * prefix, so it never depends on public URLs and never leaks across owners.
 */
export async function listLessonUploads(slug: string): Promise<LessonUploadsResult> {
  if (!isSupabaseConfigured()) return EMPTY;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { configured: true, signedIn: false, items: [] };

    const { folder } = await resolveLessonFolder(supabase, slug);
    const prefix = lessonPrefix(user.id, folder);

    const { data: objects, error } = await supabase.storage
      .from(WORK_BUCKET)
      .list(prefix, { sortBy: { column: "created_at", order: "desc" } });
    if (error || !objects) return { configured: true, signedIn: true, items: [] };

    // Skip Supabase's folder placeholder; keep only real files.
    const files = objects.filter((o) => o.name !== ".emptyFolderPlaceholder");
    if (files.length === 0) return { configured: true, signedIn: true, items: [] };

    const paths = files.map((o) => `${prefix}/${o.name}`);
    const { data: signed } = await supabase.storage
      .from(WORK_BUCKET)
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

    const signedByPath = new Map(
      (signed ?? []).map((s) => [s.path ?? "", s.signedUrl] as const),
    );

    const items: UploadView[] = files
      .map((o) => {
        const path = `${prefix}/${o.name}`;
        const signedUrl = signedByPath.get(path);
        if (!signedUrl) return null;
        const size = o.metadata?.size;
        return {
          path,
          signedUrl,
          createdAt: o.created_at ?? null,
          sizeBytes: typeof size === "number" ? size : null,
        };
      })
      .filter((v): v is UploadView => v !== null);

    return { configured: true, signedIn: true, items };
  } catch {
    // Never break the lesson page on a storage hiccup.
    return { configured: true, signedIn: false, items: [] };
  }
}

export interface DeleteResult {
  ok: boolean;
}

/**
 * Delete one upload the owner owns: remove the storage object, then the matching
 * `public.uploads` row. The leading `{user_id}/` guard is defence-in-depth on
 * top of the storage + table RLS policies.
 */
export async function deleteUpload(path: string): Promise<DeleteResult> {
  if (!isSupabaseConfigured()) return { ok: false };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false };

    // Only ever touch objects inside the caller's own prefix.
    if (!path.startsWith(`${user.id}/`)) return { ok: false };

    const { error: storageError } = await supabase.storage.from(WORK_BUCKET).remove([path]);
    if (storageError) return { ok: false };

    // Best-effort metadata cleanup — the file is already gone either way.
    await supabase.from("uploads").delete().eq("user_id", user.id).eq("storage_path", path);

    return { ok: true };
  } catch {
    return { ok: false };
  }
}
