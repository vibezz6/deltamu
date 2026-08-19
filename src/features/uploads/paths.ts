/**
 * Shared storage constants for the private `work-uploads` bucket.
 *
 * Note images (and any leftover lesson-work files) live under the owner's
 * `{user_id}/…` prefix so the storage RLS in 0003_storage.sql gates them.
 * Signed URLs are minted with {@link SIGNED_URL_TTL_SECONDS} — long enough
 * to render, never a public URL.
 */

/** Name of the PRIVATE bucket (see migration 0003_storage.sql). */
export const WORK_BUCKET = "work-uploads";

/** Signed URLs are deliberately short-lived — long enough to render, no more. */
export const SIGNED_URL_TTL_SECONDS = 60;
