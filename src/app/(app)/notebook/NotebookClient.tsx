"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { formatRelativeTime } from "@/lib/relativeTime";
import {
  deleteNote,
  pinNote,
  readNotes,
  saveNote,
  updateNote,
  type StudyNote,
} from "@/features/prep/study";

/**
 * /notebook — guest-safe sitting notes (this device only).
 * Save a short note, pin it, delete it. Calm empty state back to Today.
 */
export function NotebookClient() {
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [draft, setDraft] = useState("");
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

      {notes.length === 0 ? (
        <div className="mt-10 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6">
          <p className="text-[15px] font-medium text-[var(--ink)]">
            Nothing here yet.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            Do a sitting, then jot the one line you want to keep.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
          >
            Start today&rsquo;s sitting
          </Link>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {notes.map((note) => (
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
                    {note.slug ? `${note.slug} · ` : ""}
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
