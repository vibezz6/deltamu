// Pure, dependency-free validation for "show your work" photo uploads.
//
// Kept side-effect free (no DOM, no Supabase) so the rules — the MIME allowlist,
// the size cap, the friendly inline errors, and the extension/byte helpers — are
// unit-testable in isolation and shared by the client uploader and the (future)
// server checks alike.

/** Hard ceiling for a single upload. A phone photo of paper work fits easily. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * The image types we accept. HEIC/HEIF are included because that's what modern
 * iPhones produce by default; the browser may not be able to *preview* a HEIC,
 * but it uploads fine and the owner can still see it via a signed URL elsewhere.
 */
export const ACCEPTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

export type AcceptedMime = (typeof ACCEPTED_MIME_TYPES)[number];

/** `accept` attribute value for the file input — the allowlist as a string. */
export const ACCEPT_ATTR = ACCEPTED_MIME_TYPES.join(",");

const EXT_BY_MIME: Record<AcceptedMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** A minimal structural view of a File — keeps this module DOM-free for tests. */
export interface FileLike {
  name: string;
  type: string;
  size: number;
}

export interface ValidationOk {
  ok: true;
  mime: AcceptedMime;
  /** Lower-case extension (no dot), derived from the MIME or the filename. */
  ext: string;
}

export interface ValidationError {
  ok: false;
  /** A calm, human-readable reason suitable to show inline. */
  message: string;
}

export type ValidationResult = ValidationOk | ValidationError;

export function isAcceptedMime(mime: string): mime is AcceptedMime {
  return (ACCEPTED_MIME_TYPES as readonly string[]).includes(mime);
}

/** Human byte sizes: 920 KB, 4.7 MB — never scary precision. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
}

/**
 * Pick a sensible lower-case file extension. Prefer the MIME (authoritative),
 * fall back to the filename's extension, and finally to `jpg`.
 */
export function extensionForMime(mime: string, filename?: string): string {
  if (isAcceptedMime(mime)) return EXT_BY_MIME[mime];
  if (filename && filename.includes(".")) {
    const fromName = filename.split(".").pop()?.toLowerCase();
    if (fromName && /^[a-z0-9]{1,5}$/.test(fromName)) return fromName;
  }
  return "jpg";
}

/**
 * Validate a chosen image before it's ever uploaded. Returns either an `ok`
 * result carrying the resolved MIME + extension, or a friendly error message.
 */
export function validateImageFile(
  file: FileLike,
  maxBytes: number = MAX_UPLOAD_BYTES,
): ValidationResult {
  if (!file || file.size <= 0) {
    return { ok: false, message: "That file looks empty — try choosing it again." };
  }

  if (!isAcceptedMime(file.type)) {
    return {
      ok: false,
      message: "That file type isn't supported. Choose a JPG, PNG, WebP, or HEIC image.",
    };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      message: `That image is ${formatBytes(file.size)} — please keep it under ${formatBytes(maxBytes)}.`,
    };
  }

  return { ok: true, mime: file.type, ext: extensionForMime(file.type, file.name) };
}
