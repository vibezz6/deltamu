"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { NoteBlockType, Json } from "@/lib/supabase/types";

/**
 * Owner-only mutations for the notes workspace.
 *
 * Every entry point is a quiet, throw-free no-op unless BOTH Supabase is
 * configured AND there is a signed-in user, so the offline / unconfigured demo
 * editor (pure local state) is never asked to call these. When live, all writes
 * go through the caller's session client under owner-only RLS (`auth.uid() =
 * user_id`); the service-role key is never touched. The explicit `user_id`
 * filter on every write is defence-in-depth on top of the RLS policies.
 */

/** Resolve the session client + owner id, or null when unconfigured/anonymous. */
async function owner() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return { supabase, userId: user.id };
  } catch {
    return null;
  }
}

export interface CreateResult {
  ok: boolean;
  id: string | null;
}

export interface OkResult {
  ok: boolean;
}

/** Next sort_order (max + 1) for a filtered set of rows. */
async function nextSortOrder(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: "notebooks" | "notes",
  filter: Record<string, string | null>,
): Promise<number> {
  let query = supabase.from(table).select("sort_order");
  for (const [col, val] of Object.entries(filter)) {
    query = val === null ? query.is(col, null) : query.eq(col, val);
  }
  const { data } = await query.order("sort_order", { ascending: false }).limit(1);
  const top = data?.[0]?.sort_order;
  return typeof top === "number" ? top + 1 : 0;
}

/** Create an empty notebook for the owner. */
export async function createNotebook(title?: string): Promise<CreateResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, id: null };

  try {
    const { supabase, userId } = ctx;
    const sort = await nextSortOrder(supabase, "notebooks", { user_id: userId });
    const { data, error } = await supabase
      .from("notebooks")
      .insert({ user_id: userId, title: title?.trim() || "Untitled notebook", sort_order: sort })
      .select("id")
      .single();
    if (error || !data) return { ok: false, id: null };
    revalidatePath("/notes");
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, id: null };
  }
}

/**
 * Create a note — optionally filed in a notebook and/or nested under a parent
 * note (a subnote). Returns the new note's id so the caller can navigate to it.
 */
export async function createNote(
  notebookId?: string | null,
  parentNoteId?: string | null,
): Promise<CreateResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, id: null };

  try {
    const { supabase, userId } = ctx;
    const sort = await nextSortOrder(supabase, "notes", {
      user_id: userId,
      parent_note_id: parentNoteId ?? null,
    });
    const { data, error } = await supabase
      .from("notes")
      .insert({
        user_id: userId,
        notebook_id: notebookId ?? null,
        parent_note_id: parentNoteId ?? null,
        title: "",
        sort_order: sort,
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, id: null };

    revalidatePath("/notes");
    if (parentNoteId) revalidatePath(`/notes/${parentNoteId}`);
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, id: null };
  }
}

/** Rename a note (owner-only). */
export async function renameNote(id: string, title: string): Promise<OkResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;
    const { error } = await supabase
      .from("notes")
      .update({ title })
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { ok: false };
    revalidatePath(`/notes/${id}`);
    revalidatePath("/notes");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Delete a note (its blocks + subnotes cascade via FK). */
export async function deleteNote(id: string): Promise<OkResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;
    const { error } = await supabase.from("notes").delete().eq("id", id).eq("user_id", userId);
    if (error) return { ok: false };
    revalidatePath("/notes");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/**
 * Append a block to a note, or insert it immediately after `afterId`. The new
 * block lands at the right spot by re-sequencing the note's `sort_order`s, so
 * ordering stays stable without relying on gaps.
 */
export async function addBlock(
  noteId: string,
  type: NoteBlockType,
  afterId?: string,
): Promise<CreateResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, id: null };

  try {
    const { supabase, userId } = ctx;

    // Verify ownership of the note (defence-in-depth on top of RLS).
    const { data: note } = await supabase
      .from("notes")
      .select("id")
      .eq("id", noteId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!note) return { ok: false, id: null };

    const { data: existing } = await supabase
      .from("note_blocks")
      .select("id, sort_order")
      .eq("note_id", noteId)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true });
    const ordered = existing ?? [];

    const { data: created, error } = await supabase
      .from("note_blocks")
      .insert({
        user_id: userId,
        note_id: noteId,
        type,
        content: emptyContentFor(type),
        sort_order: ordered.length, // temporary; re-sequenced below
      })
      .select("id")
      .single();
    if (error || !created) return { ok: false, id: null };

    const ids = ordered.map((b) => b.id);
    const position = afterId ? ids.indexOf(afterId) + 1 : ids.length;
    const finalIds = ids.slice();
    finalIds.splice(position > 0 ? position : ids.length, 0, created.id);

    await resequence(supabase, userId, finalIds);

    revalidatePath(`/notes/${noteId}`);
    return { ok: true, id: created.id };
  } catch {
    return { ok: false, id: null };
  }
}

/** Persist one block's content (text / checked / alt). */
export async function updateBlock(id: string, content: Json): Promise<OkResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;
    const { error } = await supabase
      .from("note_blocks")
      .update({ content })
      .eq("id", id)
      .eq("user_id", userId);
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

/** Move a block one step up or down by swapping sort_order with its neighbour. */
export async function reorderBlock(id: string, dir: "up" | "down"): Promise<OkResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;

    const { data: block } = await supabase
      .from("note_blocks")
      .select("id, note_id, sort_order")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!block) return { ok: false };

    const { data: siblings } = await supabase
      .from("note_blocks")
      .select("id, sort_order")
      .eq("note_id", block.note_id)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true });
    if (!siblings) return { ok: false };

    const index = siblings.findIndex((b) => b.id === id);
    const target = dir === "up" ? index - 1 : index + 1;
    if (index === -1 || target < 0 || target >= siblings.length) return { ok: false };

    const a = siblings[index];
    const b = siblings[target];
    // Swap the two sort_order values.
    await supabase
      .from("note_blocks")
      .update({ sort_order: b.sort_order })
      .eq("id", a.id)
      .eq("user_id", userId);
    await supabase
      .from("note_blocks")
      .update({ sort_order: a.sort_order })
      .eq("id", b.id)
      .eq("user_id", userId);

    revalidatePath(`/notes/${block.note_id}`);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Delete a block (owner-only). */
export async function deleteBlock(id: string): Promise<OkResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;
    const { error } = await supabase
      .from("note_blocks")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

export interface ToggleResult {
  ok: boolean;
  checked: boolean;
}

/** Flip a checklist block's `checked` flag, reading-modifying-writing its JSON. */
export async function toggleChecklistItem(id: string): Promise<ToggleResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, checked: false };

  try {
    const { supabase, userId } = ctx;
    const { data: block } = await supabase
      .from("note_blocks")
      .select("content, type")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!block || block.type !== "checklist") return { ok: false, checked: false };

    const current =
      block.content && typeof block.content === "object" && !Array.isArray(block.content)
        ? (block.content as Record<string, unknown>)
        : {};
    const checked = current.checked !== true;
    const content: Json = { text: typeof current.text === "string" ? current.text : "", checked };

    const { error } = await supabase
      .from("note_blocks")
      .update({ content })
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { ok: false, checked: false };
    return { ok: true, checked };
  } catch {
    return { ok: false, checked: false };
  }
}

/**
 * Attach an already-uploaded image (an `uploads` row id) to an image block, with
 * optional alt text. The browser uploads the file to private storage + inserts
 * the `uploads` row; this just records the reference on the block.
 */
export async function attachImageToBlock(
  blockId: string,
  uploadId: string,
  alt = "",
): Promise<OkResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;
    const { error } = await supabase
      .from("note_blocks")
      .update({ upload_id: uploadId, content: { alt } })
      .eq("id", blockId)
      .eq("user_id", userId)
      .eq("type", "image");
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

/** Mint a fresh short-lived signed URL for an owned upload (image rendering). */
export async function createUploadSignedUrl(uploadId: string): Promise<{ url: string | null }> {
  const ctx = await owner();
  if (!ctx) return { url: null };

  try {
    const { supabase, userId } = ctx;
    const { data: upload } = await supabase
      .from("uploads")
      .select("storage_path")
      .eq("id", uploadId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!upload?.storage_path) return { url: null };

    const { WORK_BUCKET, SIGNED_URL_TTL_SECONDS } = await import("@/features/notes/paths");
    const { data } = await supabase.storage
      .from(WORK_BUCKET)
      .createSignedUrl(upload.storage_path, SIGNED_URL_TTL_SECONDS);
    return { url: data?.signedUrl ?? null };
  } catch {
    return { url: null };
  }
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** Empty content JSON for a fresh block of the given type. */
function emptyContentFor(type: NoteBlockType): Json {
  switch (type) {
    case "checklist":
      return { text: "", checked: false };
    case "image":
      return { alt: "" };
    case "divider":
      return {};
    case "text":
    case "heading":
    default:
      return { text: "" };
  }
}

/** Write `sort_order = index` for an ordered list of block ids. */
async function resequence(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("note_blocks")
        .update({ sort_order: index })
        .eq("id", id)
        .eq("user_id", userId),
    ),
  );
}
