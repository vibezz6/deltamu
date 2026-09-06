"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { formatRelativeTime } from "@/lib/relativeTime";
import { reflectLibrary } from "@/features/prep/reflectLibrary";
import { PREP_TRACK_A } from "@/features/stem/prep";
import {
  deleteNote,
  exportNotesJson,
  pinNote,
  readNotes,
  saveNote,
  searchNotes,
  updateNote,
  type StudyNote,
} from "@/features/prep/study";

/**
 * /notebook — guest-safe sitting notes (this device only).
 * Search, sitting tags, reflect prompt library, notes-only export.
 */
export function NotebookClient() {
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  useEffect(() => {
    setNotes(readNotes());
    setReady(true);
  }, []);

  function save() {
    const text = draft.trim();
    if (!text) return;
    saveNote(text);
    setNotes(readNotes());
    setDraft("");
  }

  const shown = query.trim() ? searchNotes(query) : notes;

  if (!ready) {
    return (
      <div className="max-w-2xl" aria-busy="true">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Notebook
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Sitting notes
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
          Reflect answers live here, on this device. No account needed.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Notebook
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
        Sitting notes
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        Reflect answers live here, on this device. No account needed.
      </p>

      <div className="mt-8">
        <label
          htmlFor="notebook-draft"
          className="text-sm font-medium text-[var(--ink)]"
        >
          New note
        </label>
        <textarea
          id="notebook-draft"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={3}
          placeholder="One line from today's sitting…"
          className="mt-2 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
        />
        <div className="mt-3">
          <Button onClick={save} disabled={!draft.trim()}>
            Save note
          </Button>
        </div>
      </div>

      <div className="mt-8">
        <label
          htmlFor="notebook-search"
          className="text-sm font-medium text-[var(--ink)]"
        >
          Search notes
        </label>
        <input
          id="notebook-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Body or sitting tag…"
          className="mt-2 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2.5 text-[15px] text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
        />
      </div>

      <details className="mt-6 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4">
        <summary className="cursor-pointer list-none text-sm font-medium text-[var(--ink)] [&::-webkit-details-marker]:hidden">
          Reflect prompts · Track A
        </summary>
        <ul className="mt-3 space-y-2">
          {reflectLibrary().map((entry) => (
            <li key={entry.slug}>
              <button
                type="button"
                onClick={() => setDraft(`${entry.prompt}\n\n(Sitting ${entry.n} · ${entry.title})`)}
                className="block w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2 text-left text-sm text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
              >
                <span className="font-mono text-[11px] text-[var(--accent)]">
                  {entry.n}
                </span>{" "}
                {entry.prompt}
              </button>
            </li>
          ))}
        </ul>
      </details>

      <div className="mt-6">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const blob = new Blob([exportNotesJson()], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `prep-notes-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
          }}
          disabled={notes.length === 0}
        >
          Export notes
        </Button>
      </div>

      {notes.length === 0 ? (
        <div className="mt-10 rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-6">
          <p className="text-[15px] font-medium text-[var(--ink)]">
            Nothing here yet.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            Do a sitting, then jot the one line you want to keep.
          </p>
          <Link
            href="/today"
            className="mt-4 inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
          >
            Start today&rsquo;s sitting
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-10 text-sm leading-relaxed text-[var(--muted)]">
          No notes match that search.
        </p>
      ) : (
        <ul className="mt-10 space-y-3">
          {shown.map((note) => (
            <li
              key={note.id}
              className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4"
            >
              {editingId === note.id ? (
                <>
                  <textarea
                    value={editDraft}
                    onChange={(event) => setEditDraft(event.target.value)}
                    rows={3}
                    aria-label="Edit note"
                    className="w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        setNotes(updateNote(note.id, editDraft));
                        setEditingId(null);
                      }}
                    >
                      Save
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[15px] leading-relaxed text-[var(--ink)]">
                    {note.text}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                    {note.slug
                      ? `${PREP_TRACK_A.find((entry) => entry.slug === note.slug)?.title ?? note.slug} · `
                      : ""}
                    {formatRelativeTime(new Date(note.createdAt).toISOString())}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditDraft(note.text);
                        setEditingId(note.id);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => pinNote(note)}
                    >
                      Pin
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setNotes(deleteNote(note.id))}
                    >
                      Delete
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
