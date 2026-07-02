import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { WORK_BUCKET, SIGNED_URL_TTL_SECONDS } from "@/features/notes/paths";
import {
  blockFromRow,
  notePreview,
  notePreviewFromRows,
  type NoteBlock,
  type NoteBlockPreviewRow,
} from "@/features/notes/blocks";
import type { Json } from "@/lib/supabase/types";

/**
 * Server-only read layer for the notes workspace.
 *
 * Every read runs against the SERVER Supabase client (anon key + the caller's
 * session cookies), so owner-only RLS on `notebooks` / `notes` / `note_blocks`
 * (`auth.uid() = user_id`) is what scopes the rows — there is no cross-owner
 * read path here. The service-role key is never touched.
 *
 * Plug-in-ready: callers guard with `isSupabaseConfigured()` and a sign-in
 * check, but each function is also defensively a safe, empty result when
 * unconfigured or anonymous, so a page can always fall back to the bundled demo.
 */

export interface NotebookView {
  id: string;
  title: string | null;
  color: string | null;
  sortOrder: number;
}

export interface NoteSummary {
  id: string;
  title: string | null;
  notebookId: string | null;
  /** Set only on lesson-linked notes (the WI-2 "what tripped you up" note). */
  lessonId: string | null;
  /** The linked lesson's title, for a calm "From <lesson>" label. */
  lessonTitle: string | null;
  updatedAt: string | null;
  subnoteCount: number;
  /** A calm one-line preview built from the note's first blocks. */
  preview: string | null;
}

export interface NoteDetail {
  id: string;
  title: string | null;
  notebookId: string | null;
  parentNoteId: string | null;
  updatedAt: string | null;
  blocks: NoteBlock[];
  subnotes: { id: string; title: string | null; updatedAt: string | null }[];
  /** If this note is a lesson reflection, the linked lesson info for context. */
  lessonSlug?: string | null;
  lessonTitle?: string | null;
}

export interface ReviewSnapshot {
  configured: boolean;
  signedIn: boolean;
  recentNotes: { id: string; title: string | null; updatedAt: string | null }[];
  dueReviews: { label: string; dueAt: string | null }[];
  recentMistakes: { label: string; mistakeType: string | null; at: string | null }[];
}

/**
 * One due review item for the ACTIVE /review drill — a review_items row joined
 * to its seeded problem (world-readable) and the problem's lesson title. The raw
 * `choices` / `answer` JSON is carried through so the (pure, testable) drill
 * model can format a human-readable answer for the self-check reveal.
 */
export interface DueReviewItem {
  reviewItemId: string;
  problemId: string;
  lessonTitle: string | null;
  prompt: string;
  choices: Json | null;
  answer: Json | null;
  explanation: string | null;
  streak: number;
}

const EMPTY_REVIEW: ReviewSnapshot = {
  configured: false,
  signedIn: false,
  recentNotes: [],
  dueReviews: [],
  recentMistakes: [],
};

/** The signed-in owner's id, or null when unconfigured / anonymous. */
async function ownerId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

export interface NotesViewer {
  configured: boolean;
  signedIn: boolean;
}

/**
 * Whether the workspace should run live (configured + signed in) or fall back to
 * the bundled demo. The pages use `signedIn` to choose live persistence.
 */
export async function getNotesViewer(): Promise<NotesViewer> {
  const configured = isSupabaseConfigured();
  if (!configured) return { configured: false, signedIn: false };
  const uid = await ownerId();
  return { configured: true, signedIn: uid !== null };
}

/** The owner's notebooks, in display order. Empty when unconfigured/anonymous. */
export async function listNotebooks(): Promise<NotebookView[]> {
  const uid = await ownerId();
  if (!uid) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notebooks")
      .select("id, title, color, sort_order")
      .eq("user_id", uid)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error || !data) return [];
    return data.map((n) => ({
      id: n.id,
      title: n.title,
      color: n.color,
      sortOrder: n.sort_order,
    }));
  } catch {
    return [];
  }
}

/**
 * Top-level notes (no parent), optionally filtered to one notebook, newest
 * edits first. A single query over all of the owner's notes also yields each
 * note's subnote count, so the list can show "N notes" without an N+1.
 */
export async function listNotes(notebookId?: string): Promise<NoteSummary[]> {
  const uid = await ownerId();
  if (!uid) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notes")
      .select("id, title, notebook_id, parent_note_id, lesson_id, updated_at, sort_order")
      .eq("user_id", uid)
      .order("updated_at", { ascending: false });
    if (error || !data) return [];

    const childCount = new Map<string, number>();
    for (const note of data) {
      if (note.parent_note_id) {
        childCount.set(note.parent_note_id, (childCount.get(note.parent_note_id) ?? 0) + 1);
      }
    }

    const topLevel = data
      .filter((n) => !n.parent_note_id)
      .filter((n) => (notebookId ? n.notebook_id === notebookId : true));

    // Real one-line previews from each note's first blocks (one grouped read;
    // image signed URLs aren't needed for text), plus lesson labels for the
    // lesson-linked "what tripped you up" notes.
    const [previewByNote, lessonTitleById] = await Promise.all([
      previewsForNotes(
        supabase,
        uid,
        topLevel.map((n) => n.id),
      ),
      lessonTitlesFor(
        supabase,
        topLevel.map((n) => n.lesson_id).filter((x): x is string => Boolean(x)),
      ),
    ]);

    return topLevel.map((n) => ({
      id: n.id,
      title: n.title,
      notebookId: n.notebook_id,
      lessonId: n.lesson_id,
      lessonTitle: n.lesson_id ? (lessonTitleById.get(n.lesson_id) ?? null) : null,
      updatedAt: n.updated_at,
      subnoteCount: childCount.get(n.id) ?? 0,
      preview: previewByNote.get(n.id) ?? null,
    }));
  } catch {
    return [];
  }
}

/** note_id → a calm one-line preview, from each note's first blocks (one query). */
async function previewsForNotes(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uid: string,
  noteIds: string[],
): Promise<Map<string, string>> {
  if (noteIds.length === 0) return new Map();

  const { data } = await supabase
    .from("note_blocks")
    .select("id, note_id, type, content, upload_id, sort_order")
    .eq("user_id", uid)
    .in("note_id", noteIds)
    .order("note_id", { ascending: true })
    .order("sort_order", { ascending: true });

  const rowsByNote = new Map<string, NoteBlockPreviewRow[]>();
  for (const row of data ?? []) {
    const list = rowsByNote.get(row.note_id) ?? [];
    list.push({ id: row.id, type: row.type, content: row.content, upload_id: row.upload_id });
    rowsByNote.set(row.note_id, list);
  }

  const result = new Map<string, string>();
  for (const [noteId, rows] of rowsByNote) {
    result.set(noteId, notePreviewFromRows(rows));
  }
  return result;
}

/** lesson id → title, for labelling lesson-linked notes. */
async function lessonTitlesFor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  lessonIds: string[],
): Promise<Map<string, string>> {
  const ids = [...new Set(lessonIds)];
  if (ids.length === 0) return new Map();
  const { data } = await supabase.from("lessons").select("id, title").in("id", ids);
  return new Map((data ?? []).map((l) => [l.id, l.title] as const));
}

/**
 * One note with its ordered blocks and immediate subnotes. Image blocks are
 * resolved to short-lived SIGNED URLs (never public) by looking their
 * `upload_id` back through the owner's `uploads` rows to a storage key. Returns
 * null when unconfigured, anonymous, or the note isn't the caller's.
 */
export async function getNoteWithBlocks(id: string): Promise<NoteDetail | null> {
  const uid = await ownerId();
  if (!uid) return null;

  try {
    const supabase = await createClient();

    const { data: note } = await supabase
      .from("notes")
      .select("id, title, notebook_id, parent_note_id, updated_at, lesson_id")
      .eq("id", id)
      .eq("user_id", uid)
      .maybeSingle();
    if (!note) return null;

    const { data: rows } = await supabase
      .from("note_blocks")
      .select("id, type, content, upload_id, sort_order")
      .eq("note_id", id)
      .eq("user_id", uid)
      .order("sort_order", { ascending: true });

    const blockRows = rows ?? [];
    const signedByUpload = await resolveImageUrls(supabase, uid, blockRows);
    const blocks = blockRows.map((row) =>
      blockFromRow(row, row.upload_id ? (signedByUpload.get(row.upload_id) ?? null) : null),
    );

    const { data: children } = await supabase
      .from("notes")
      .select("id, title, updated_at")
      .eq("parent_note_id", id)
      .eq("user_id", uid)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    // Fetch linked lesson info if present (small improvement for context in detail view).
    let lessonSlug: string | null = null;
    let lessonTitle: string | null = null;
    const noteWithLesson = note as { lesson_id?: string | null };
    if (noteWithLesson.lesson_id) {
      const { data: les } = await supabase
        .from("lessons")
        .select("slug, title")
        .eq("id", noteWithLesson.lesson_id)
        .maybeSingle();
      if (les) {
        lessonSlug = les.slug;
        lessonTitle = les.title;
      }
    }

    return {
      id: note.id,
      title: note.title,
      notebookId: note.notebook_id,
      parentNoteId: note.parent_note_id,
      updatedAt: note.updated_at,
      blocks,
      subnotes: (children ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updated_at,
      })),
      lessonSlug,
      lessonTitle,
    };
  } catch {
    return null;
  }
}

/** upload_id → signed URL for every image block that has an upload. */
async function resolveImageUrls(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uid: string,
  rows: { type: string; upload_id: string | null }[],
): Promise<Map<string, string>> {
  const uploadIds = rows
    .filter((r) => r.type === "image" && r.upload_id)
    .map((r) => r.upload_id as string);
  if (uploadIds.length === 0) return new Map();

  const { data: uploads } = await supabase
    .from("uploads")
    .select("id, storage_path")
    .eq("user_id", uid)
    .in("id", uploadIds);
  if (!uploads || uploads.length === 0) return new Map();

  const pathByUpload = new Map<string, string>();
  for (const u of uploads) {
    if (u.storage_path) pathByUpload.set(u.id, u.storage_path);
  }
  const paths = [...pathByUpload.values()];
  if (paths.length === 0) return new Map();

  const { data: signed } = await supabase.storage
    .from(WORK_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
  const urlByPath = new Map((signed ?? []).map((s) => [s.path ?? "", s.signedUrl] as const));

  const result = new Map<string, string>();
  for (const [uploadId, path] of pathByUpload) {
    const url = urlByPath.get(path);
    if (url) result.set(uploadId, url);
  }
  return result;
}

/**
 * A calm "what you've been working on" snapshot: recent notes, due SRS review
 * items, and recent mistakes — read owner-only. Encouraging, not a quiz. Each
 * section degrades to empty independently so one missing table never breaks it.
 */
export async function getReviewSnapshot(): Promise<ReviewSnapshot> {
  const uid = await ownerId();
  if (!uid) return EMPTY_REVIEW;

  try {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();

    const [recentNotes, dueReviews, recentMistakes] = await Promise.all([
      recentNotesFor(supabase, uid),
      dueReviewsFor(supabase, uid, nowIso),
      recentMistakesFor(supabase, uid),
    ]);

    return { configured: true, signedIn: true, recentNotes, dueReviews, recentMistakes };
  } catch {
    return { ...EMPTY_REVIEW, configured: true, signedIn: true };
  }
}

/**
 * The owner's `review_items` that are due now (`due_at <= now`), joined to their
 * seeded problem and the problem's lesson title — the data behind the ACTIVE
 * /review drill. Owner-only (RLS + explicit `user_id`), newest-due first, capped
 * at `limit`. Empty (never throws) when unconfigured / anonymous, so /review can
 * always fall back to a calm preview.
 *
 * Read with separate queries (no PostgREST embed) to match the rest of this
 * module and keep the hand-written types honest. `problems` is world-readable,
 * so the join returns the prompt/answer the bundled player already shows; the
 * row set itself is owner-scoped, so only the owner's due problems load.
 */
export async function getDueReviewDrill(limit = 10): Promise<DueReviewItem[]> {
  const uid = await ownerId();
  if (!uid) return [];

  try {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();

    const { data: items } = await supabase
      .from("review_items")
      .select("id, problem_id, due_at, streak")
      .eq("user_id", uid)
      .lte("due_at", nowIso)
      .order("due_at", { ascending: true })
      .limit(limit);
    if (!items || items.length === 0) return [];

    const problemIds = items.map((i) => i.problem_id);
    const { data: problems } = await supabase
      .from("problems")
      .select("id, prompt, choices, answer, explanation")
      .in("id", problemIds);
    const problemById = new Map((problems ?? []).map((p) => [p.id, p] as const));

    const labels = await lessonLabelsForProblems(supabase, problemIds);

    return items
      .map((i): DueReviewItem | null => {
        const p = problemById.get(i.problem_id);
        if (!p) return null; // a review row whose problem vanished — skip quietly
        return {
          reviewItemId: i.id,
          problemId: i.problem_id,
          lessonTitle: labels.get(i.problem_id) ?? null,
          prompt: p.prompt,
          choices: p.choices,
          answer: p.answer,
          explanation: p.explanation,
          streak: i.streak ?? 0,
        };
      })
      .filter((x): x is DueReviewItem => x !== null);
  } catch {
    return [];
  }
}

async function recentNotesFor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uid: string,
): Promise<ReviewSnapshot["recentNotes"]> {
  const { data } = await supabase
    .from("notes")
    .select("id, title, updated_at")
    .eq("user_id", uid)
    .is("parent_note_id", null)
    .order("updated_at", { ascending: false })
    .limit(5);
  return (data ?? []).map((n) => ({ id: n.id, title: n.title, updatedAt: n.updated_at }));
}

async function dueReviewsFor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uid: string,
  nowIso: string,
): Promise<ReviewSnapshot["dueReviews"]> {
  const { data: items } = await supabase
    .from("review_items")
    .select("problem_id, due_at")
    .eq("user_id", uid)
    .lte("due_at", nowIso)
    .order("due_at", { ascending: true })
    .limit(6);
  if (!items || items.length === 0) return [];

  const labels = await lessonLabelsForProblems(
    supabase,
    items.map((i) => i.problem_id),
  );
  return items.map((i) => ({
    label: labels.get(i.problem_id) ?? "A review",
    dueAt: i.due_at,
  }));
}

async function recentMistakesFor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uid: string,
): Promise<ReviewSnapshot["recentMistakes"]> {
  const { data: attempts } = await supabase
    .from("lesson_attempts")
    .select("lesson_id, mistake_type, created_at")
    .eq("user_id", uid)
    .eq("is_correct", false)
    .order("created_at", { ascending: false })
    .limit(5);
  if (!attempts || attempts.length === 0) return [];

  const lessonIds = [...new Set(attempts.map((a) => a.lesson_id))];
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, title")
    .in("id", lessonIds);
  const titleById = new Map((lessons ?? []).map((l) => [l.id, l.title] as const));

  return attempts.map((a) => ({
    label: titleById.get(a.lesson_id) ?? "A lesson",
    mistakeType: a.mistake_type,
    at: a.created_at,
  }));
}

/** problem_id → its lesson title, for labelling due review items. */
async function lessonLabelsForProblems(
  supabase: Awaited<ReturnType<typeof createClient>>,
  problemIds: string[],
): Promise<Map<string, string>> {
  const ids = [...new Set(problemIds)];
  if (ids.length === 0) return new Map();

  const { data: problems } = await supabase
    .from("problems")
    .select("id, lesson_id")
    .in("id", ids);
  if (!problems || problems.length === 0) return new Map();

  const lessonIds = [...new Set(problems.map((p) => p.lesson_id))];
  const { data: lessons } = await supabase.from("lessons").select("id, title").in("id", lessonIds);
  const titleByLesson = new Map((lessons ?? []).map((l) => [l.id, l.title] as const));

  const result = new Map<string, string>();
  for (const p of problems) {
    const title = titleByLesson.get(p.lesson_id);
    if (title) result.set(p.id, title);
  }
  return result;
}

/** Re-export so consumers can build calm note previews from blocks. */
export { notePreview };
