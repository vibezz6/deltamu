import type { NoteSummary } from "@/features/notes/queries";

/** The fields a note search matches against. */
type Searchable = Pick<NoteSummary, "title" | "preview" | "lessonTitle">;

/**
 * Case-insensitive substring match across a note's title, one-line preview, and
 * lesson label. An empty / whitespace query matches everything. Pure + null-safe
 * so the notes list can filter instantly client-side (full-body server search is
 * a documented scale-up — see docs/NOTES_STRUCTURE.md NS-2b).
 */
export function noteMatchesQuery(note: Searchable, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  const haystack = [note.title, note.preview, note.lessonTitle]
    .filter((s): s is string => Boolean(s))
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

/** Filter a note list by a query (returns a copy of all on an empty query). */
export function filterNotes<T extends Searchable>(notes: readonly T[], query: string): T[] {
  if (query.trim() === "") return notes.slice();
  return notes.filter((note) => noteMatchesQuery(note, query));
}
