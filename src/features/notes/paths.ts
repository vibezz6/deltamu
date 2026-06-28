/**
 * Storage-key convention for inline note images.
 *
 * Note images live in the SAME private bucket as lesson work uploads
 * (`work-uploads`), under the owner's own prefix so the storage RLS in
 * 0003_storage.sql gates them exactly the same way:
 *
 *     {user_id}/notes/{note_id}/{uuid}.{ext}
 *
 * The leading `{user_id}/` is what ownership is enforced on; the `notes/`
 * segment just keeps note images tidily separate from per-lesson work. Signed
 * URLs are minted with the shared {@link SIGNED_URL_TTL_SECONDS} — long enough
 * to render, never a public URL.
 */

import { WORK_BUCKET, SIGNED_URL_TTL_SECONDS } from "@/features/uploads/paths";

export { WORK_BUCKET, SIGNED_URL_TTL_SECONDS };

/** Folder segment that separates note images from lesson work. */
export const NOTES_IMAGE_FOLDER = "notes";

/** Per-user, per-note image folder prefix (no trailing slash). */
export function noteImagePrefix(userId: string, noteId: string): string {
  return `${userId}/${NOTES_IMAGE_FOLDER}/${noteId}`;
}

/** Full object key for a freshly chosen note image. */
export function buildNoteImagePath(
  userId: string,
  noteId: string,
  uuid: string,
  ext: string,
): string {
  return `${noteImagePrefix(userId, noteId)}/${uuid}.${ext}`;
}
