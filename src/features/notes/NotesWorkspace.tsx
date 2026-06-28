"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FilePlus2, FolderPlus, Notebook } from "lucide-react";
import { cn } from "@/lib/cn";
import { createNote, createNotebook } from "@/features/notes/actions";
import type { NoteSummary, NotebookView } from "@/features/notes/queries";

interface NotesWorkspaceProps {
  notebooks: NotebookView[];
  notes: NoteSummary[];
  /** True only when configured + signed in — enables live create. */
  persist: boolean;
}

interface Group {
  key: string;
  title: string;
  notes: NoteSummary[];
}

/**
 * NotesWorkspace — the calm notes index. A single, scannable list grouped by
 * notebook (plus an "Unfiled" group), with quiet New note / New notebook
 * affordances. Live when persist=true; a read-only preview otherwise (the demo
 * page passes its sample notebook + note here so the workspace is screenshot-
 * able with no backend).
 */
export function NotesWorkspace({ notebooks, notes, persist }: NotesWorkspaceProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "note" | "notebook">(null);

  const onNewNote = useCallback(async () => {
    if (!persist || busy) return;
    setBusy("note");
    const { ok, id } = await createNote();
    setBusy(null);
    if (ok && id) router.push(`/notes/${id}`);
  }, [persist, busy, router]);

  const onNewNotebook = useCallback(async () => {
    if (!persist || busy) return;
    setBusy("notebook");
    await createNotebook();
    setBusy(null);
    router.refresh();
  }, [persist, busy, router]);

  const groups = groupNotes(notebooks, notes);
  const empty = notes.length === 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          onClick={onNewNote}
          disabled={!persist || busy !== null}
          busy={busy === "note"}
          title={persist ? "Create a new note" : "Connect to create notes"}
          icon={<FilePlus2 className="h-4 w-4" aria-hidden />}
          label="New note"
          primary
        />
        <ActionButton
          onClick={onNewNotebook}
          disabled={!persist || busy !== null}
          busy={busy === "notebook"}
          title={persist ? "Create a new notebook" : "Connect to create notebooks"}
          icon={<FolderPlus className="h-4 w-4" aria-hidden />}
          label="New notebook"
        />
      </div>

      {empty ? (
        <EmptyNotes persist={persist} />
      ) : (
        <div className="mt-8 space-y-9">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.title}>
              <h2 className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
                <Notebook className="h-3.5 w-3.5" aria-hidden /> {group.title}
              </h2>
              {group.notes.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--muted)]">No notes here yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--hairline)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)]">
                  {group.notes.map((note) => (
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
                        </div>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-[var(--muted)]"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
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
  primary?: boolean;
}

function ActionButton({ onClick, disabled, busy, title, icon, label, primary }: ActionButtonProps) {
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
        primary
          ? "border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] hover:border-[var(--accent-hover)]"
          : "border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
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

/** Group top-level notes under their notebook, with an "Unfiled" catch-all. */
function groupNotes(notebooks: NotebookView[], notes: NoteSummary[]): Group[] {
  const byNotebook = new Map<string, NoteSummary[]>();
  const unfiled: NoteSummary[] = [];

  for (const note of notes) {
    if (note.notebookId) {
      const list = byNotebook.get(note.notebookId) ?? [];
      list.push(note);
      byNotebook.set(note.notebookId, list);
    } else {
      unfiled.push(note);
    }
  }

  const groups: Group[] = notebooks.map((nb) => ({
    key: nb.id,
    title: nb.title?.trim() || "Untitled notebook",
    notes: byNotebook.get(nb.id) ?? [],
  }));

  if (unfiled.length > 0) {
    groups.push({ key: "unfiled", title: "Unfiled", notes: unfiled });
  }

  // Drop empty notebooks from the view only when there are real notes elsewhere,
  // so a brand-new notebook still shows its (empty) section.
  return groups.filter((g) => g.notes.length > 0 || notebooks.some((nb) => nb.id === g.key));
}
