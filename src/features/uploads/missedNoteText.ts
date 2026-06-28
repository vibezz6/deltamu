// Pure, dependency-free helpers for the "What tripped you up?" missed-work note.
//
// Kept side-effect free (no DOM, no React, no Supabase) so the normalization +
// save-trigger rules are unit-testable in isolation and shared by the client
// component (MissedNote) and the tests alike.

/** Trim surrounding whitespace; the stored reflection is always trimmed. */
export function normalizeNoteText(value: string): string {
  return value.trim();
}

/**
 * Decide whether a blur/commit should actually persist, given the current text,
 * the last value we persisted (`null` = never saved), and whether a note row
 * already exists.
 *
 * We persist only when the normalized text CHANGED since the last save, and we
 * never create a brand-new note out of empty text — but we DO allow clearing an
 * existing note. This keeps the notes workspace calm (no empty or duplicate
 * note spam) and avoids redundant writes on every blur.
 */
export function shouldPersistMissedNote(args: {
  current: string;
  lastSaved: string | null;
  hasNote: boolean;
}): boolean {
  const next = normalizeNoteText(args.current);
  const prev = args.lastSaved === null ? null : normalizeNoteText(args.lastSaved);

  if (next === (prev ?? "")) return false; // unchanged since the last save
  if (next.length === 0 && !args.hasNote) return false; // nothing to create
  return true;
}
