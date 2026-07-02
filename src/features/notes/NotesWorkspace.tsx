"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FilePlus2, Notebook, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { createNote } from "@/features/notes/actions";
import { filterNotes } from "@/features/notes/search";
import { formatRelativeTime } from "@/lib/relativeTime";
import type { NoteSummary } from "@/features/notes/queries";

interface NotesWorkspaceProps {
  notes: NoteSummary[];
  /** True only when configured + signed in — enables live create. */
  persist: boolean;
}

/**
 * NotesWorkspace — the calm notes index: one flat, newest-first list of your
 * notes with a single quiet "New note" affordance. No notebooks, no grouping —
 * just your notes. Live when persist=true; a read-only preview otherwise (the
 * demo page passes its sample note here so the workspace is screenshot-able with
 * no backend).
 */
export function NotesWorkspace({ notes, persist }: NotesWorkspaceProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // Relative timestamps render only after mount, so the server and the first
  // client render agree (no hydration mismatch at a band boundary).
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const [query, setQuery] = useState("");
  // Small improvement: quick filter for notes that came from lesson reflections.
  // This makes it easy to find "what tripped me up" notes across the flat list.
  const [lessonOnly, setLessonOnly] = useState(false);

  const onNewNote = useCallback(async () => {
    if (!persist || busy) return;
    setBusy(true);
    const { ok, id } = await createNote();
    setBusy(false);
    if (ok && id) router.push(`/notes/${id}`);
  }, [persist, busy, router]);

  const empty = notes.length === 0;
  let visible = filterNotes(notes, query);
  if (lessonOnly) {
    visible = visible.filter((n) => !!n.lessonTitle);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          onClick={onNewNote}
          disabled={!persist || busy}
          busy={busy}
          title={persist ? "Create a new note" : "Connect to create notes"}
          icon={<FilePlus2 className="h-4 w-4" aria-hidden />}
          label="New note"
        />
        {/* Lesson notes filter — small UX win for quickly finding reflections
            tied to specific lessons (common after deep-work sessions). */}
        <button
          type="button"
          onClick={() => setLessonOnly(!lessonOnly)}
          className={cn(
            "inline-flex min-h-9 items-center gap-2 rounded-[var(--radius)] px-3 py-1.5 text-[13px] font-medium transition-colors",
            "outline-none focus-visible:shadow-[var(--focus-ring)] border",
            lessonOnly
              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
              : "border-[var(--rule)] text-[var(--text-subtle)] hover:text-[var(--ink)]"
          )}
          aria-pressed={lessonOnly}
        >
          <Notebook className="h-4 w-4" aria-hidden />
          {lessonOnly ? "All notes" : "Lesson reflections"}
        </button>
      </div>

      {empty ? (
        <EmptyNotes persist={persist} />
      ) : (
        <>
          <div className="relative mt-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your notes"
              aria-label="Search your notes"
              className="w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] py-2 pl-9 pr-3 text-[14px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)] focus-visible:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)]"
            />
          </div>

          {visible.length === 0 ? (
            <p className="mt-6 rounded-[var(--radius-lg)] border border-dashed border-[var(--hairline)] px-4 py-8 text-center text-sm text-[var(--muted)]">
              No notes match “{query.trim()}”.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-[var(--hairline)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)]">
              {visible.map((note) => (
                <li key={note.id}>
                  <Link
                    href={`/notes/${note.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 outline-none transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_5%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--accent)_5%,transparent)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[var(--ink)]">
                        {note.title?.trim() || "Untitled note"}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] leading-relaxed text-[var(--muted)]">
                        {note.preview?.trim() ||
                          (note.subnoteCount > 0
                            ? `${note.subnoteCount} subnote${note.subnoteCount === 1 ? "" : "s"}`
                            : "No additional text")}
                      </p>
                      {note.lessonTitle ? (
                        <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          From {note.lessonTitle}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {now !== null && note.updatedAt ? (
                        <span className="tabular font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                          {formatRelativeTime(note.updatedAt, now)}
                        </span>
                      ) : null}
                      <ChevronRight className="h-4 w-4 text-[var(--muted)]" aria-hidden />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

interface ActionButtonProps {
  onClick: () => void;
  disabled: boolean;
  busy: boolean;
  title: string;
  icon: React.ReactNode;
  label: string;
}

function ActionButton({ onClick, disabled, busy, title, icon, label }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-busy={busy || undefined}
      className={cn(
        "inline-flex min-h-9 items-center gap-2 rounded-[var(--radius)] px-3 py-1.5 text-[13px] font-medium transition-colors",
        "outline-none focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-50",
        "border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] hover:border-[var(--accent-hover)]",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function EmptyNotes({ persist }: { persist: boolean }) {
  return (
    <div className="mt-8 rounded-[var(--radius-lg)] border border-dashed border-[var(--hairline)] px-6 py-12 text-center">
      <Notebook className="mx-auto h-6 w-6 text-[var(--muted)]" aria-hidden />
      <p className="mt-3 text-[15px] font-medium text-[var(--ink)]">A clean page</p>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
        {persist
          ? "Start a note to think on paper — text, headings, checklists, images, and dividers, all in one calm place."
          : "Connect a Supabase project and sign in to start writing. Until then, open the sample note to see how it feels."}
      </p>
    </div>
  );
}
