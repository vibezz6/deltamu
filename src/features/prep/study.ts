"use client";

/**
 * Notebook + Pins — minimal guest-safe study capture (localStorage v1).
 * No account, no backend. Notes hold reflect answers; pins hold sittings
 * (and notes) worth a quick return.
 */

export interface StudyNote {
  id: string;
  text: string;
  slug: string | null;
  createdAt: number;
  /** Curriculum node this field note is tagged to. Omitted on older notes. */
  topicId?: string | null;
}

export interface StudyPin {
  id: string;
  kind: "sitting" | "note";
  slug: string | null;
  noteId: string | null;
  title: string;
  createdAt: number;
}

const NOTES_KEY = "prep_notebook";
const PINS_KEY = "prep_pins";

function uid(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeList(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

function validNote(raw: unknown): StudyNote | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.id !== "string" || typeof rec.text !== "string") return null;
  if (typeof rec.createdAt !== "number") return null;
  return {
    id: rec.id,
    text: rec.text,
    slug: typeof rec.slug === "string" ? rec.slug : null,
    createdAt: rec.createdAt,
    ...(typeof rec.topicId === "string" ? { topicId: rec.topicId } : {}),
  };
}

function validPin(raw: unknown): StudyPin | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.id !== "string" || typeof rec.title !== "string") return null;
  if (rec.kind !== "sitting" && rec.kind !== "note") return null;
  if (typeof rec.createdAt !== "number") return null;
  return {
    id: rec.id,
    kind: rec.kind,
    slug: typeof rec.slug === "string" ? rec.slug : null,
    noteId: typeof rec.noteId === "string" ? rec.noteId : null,
    title: rec.title,
    createdAt: rec.createdAt,
  };
}

export function readNotes(): StudyNote[] {
  return readList<unknown>(NOTES_KEY)
    .map(validNote)
    .filter((note): note is StudyNote => note !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Client-side search over note body + sitting tag. Empty query = all. */
export function searchNotes(query: string): StudyNote[] {
  const q = query.trim().toLowerCase();
  if (!q) return readNotes();
  return readNotes().filter(
    (note) =>
      note.text.toLowerCase().includes(q) ||
      (note.slug ?? "").toLowerCase().includes(q) ||
      (note.topicId ?? "").toLowerCase().includes(q),
  );
}

/** Notes-only export (plain JSON, separate from the full backup blob). */
export function exportNotesJson(): string {
  return JSON.stringify({ v: 2, kind: "prep-notes", notes: readNotes() }, null, 2);
}

export function saveNote(
  text: string,
  slug: string | null = null,
  topicId: string | null = null,
): StudyNote {
  const note: StudyNote = {
    id: uid(),
    text,
    slug,
    createdAt: Date.now(),
    ...(topicId ? { topicId } : {}),
  };
  writeList(NOTES_KEY, [...readNotes(), note]);
  return note;
}

export function deleteNote(id: string): StudyNote[] {
  const next = readNotes().filter((note) => note.id !== id);
  writeList(NOTES_KEY, next);
  return next;
}

export function updateNote(id: string, text: string): StudyNote[] {
  const trimmed = text.trim();
  if (!trimmed) return readNotes();
  const next = readNotes().map((note) =>
    note.id === id ? { ...note, text: trimmed.slice(0, 2000) } : note,
  );
  writeList(NOTES_KEY, next);
  return next;
}

export function readPins(): StudyPin[] {
  return readList<unknown>(PINS_KEY)
    .map(validPin)
    .filter((pin): pin is StudyPin => pin !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function pinSitting(slug: string, title: string): StudyPin {
  const existing = readPins().find((pin) => pin.kind === "sitting" && pin.slug === slug);
  if (existing) return existing;
  const pin: StudyPin = { id: uid(), kind: "sitting", slug, noteId: null, title, createdAt: Date.now() };
  writeList(PINS_KEY, [...readPins(), pin]);
  return pin;
}

export function pinNote(note: StudyNote): StudyPin {
  const existing = readPins().find((pin) => pin.kind === "note" && pin.noteId === note.id);
  if (existing) return existing;
  const pin: StudyPin = {
    id: uid(),
    kind: "note",
    slug: note.slug,
    noteId: note.id,
    title: note.text.slice(0, 60),
    createdAt: Date.now(),
  };
  writeList(PINS_KEY, [...readPins(), pin]);
  return pin;
}

export function unpin(id: string): StudyPin[] {
  const next = readPins().filter((pin) => pin.id !== id);
  writeList(PINS_KEY, next);
  return next;
}

export function isPinnedSitting(slug: string): boolean {
  return readPins().some((pin) => pin.kind === "sitting" && pin.slug === slug);
}
