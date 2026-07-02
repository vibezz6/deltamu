"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CornerDownRight, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { BlockEditor } from "@/features/notes/BlockEditor";
import { createNote, renameNote } from "@/features/notes/actions";
import type { NoteDetail } from "@/features/notes/queries";

interface NoteScreenProps {
  note: NoteDetail;
  /** True only when configured + signed in — drives live persistence. */
  persist: boolean;
  /** Where the back link points (parent note, or the notes index). */
  backHref: string;
  backLabel: string;
}

/**
 * NoteScreen — a single note surface: an editable title, the block editor, and
 * any nested subnotes (with a calm "add subnote"). Title edits debounce before
 * saving; everything is local-only in the offline preview (persist=false).
 */
export function NoteScreen({ note, persist, backHref, backLabel }: NoteScreenProps) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title ?? "");
  const [creating, setCreating] = useState(false);
  const [mode, setMode] = useState<"write" | "read">("write");
  const subnotes = note.subnotes;
  const titleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timer = titleTimer;
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const onTitle = useCallback(
    (value: string) => {
      setTitle(value);
      if (!persist) return;
      if (titleTimer.current) clearTimeout(titleTimer.current);
      titleTimer.current = setTimeout(() => {
        void renameNote(note.id, value);
      }, 600);
    },
    [persist, note.id],
  );

  const onAddSubnote = useCallback(async () => {
    if (!persist || creating) return;
    setCreating(true);
    const { ok, id } = await createNote(note.notebookId, note.id);
    setCreating(false);
    if (ok && id) router.push(`/notes/${id}`);
  }, [persist, creating, note.notebookId, note.id, router]);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={backHref}
          className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
        >
          ← {backLabel}
        </Link>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>

      {/* Small improvement: prominent lesson context when this note came from a
          "what tripped you up?" reflection. Makes navigation back to the source
          lesson trivial and reinforces the paper-first + reflection loop. */}
      {note.lessonSlug && note.lessonTitle && (
        <div className="mt-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--muted)] flex items-center gap-2">
          <CornerDownRight className="h-3.5 w-3.5" aria-hidden />
          Reflection from lesson:{" "}
          <Link
            href={`/learn/${note.lessonSlug}`}
            className="font-medium text-[var(--ink)] underline decoration-dotted underline-offset-2 hover:text-[var(--accent)]"
          >
            {note.lessonTitle}
          </Link>
        </div>
      )}

      {mode === "read" ? (
        <h1
          className={cn(
            "mt-6 text-3xl font-semibold tracking-tight",
            title.trim() ? "text-[var(--ink)]" : "text-[var(--muted)]",
          )}
        >
          {title.trim() || "Untitled note"}
        </h1>
      ) : (
        <input
          value={title}
          onChange={(e) => onTitle(e.target.value)}
          placeholder="Untitled note"
          aria-label="Note title"
          className="mt-6 block w-full border-0 bg-transparent p-0 text-3xl font-semibold tracking-tight text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
        />
      )}

      <div className="mt-6">
        <BlockEditor
          noteId={note.id}
          initialBlocks={note.blocks}
          persist={persist}
          readOnly={mode === "read"}
        />
      </div>

      <section className="mt-12 border-t border-[var(--hairline)] pt-6" aria-label="Subnotes">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
            <CornerDownRight className="h-3.5 w-3.5" aria-hidden /> Subnotes
          </h2>
          <button
            type="button"
            onClick={onAddSubnote}
            disabled={!persist || creating}
            title={persist ? "Add a subnote" : "Connect to add subnotes"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] px-2.5 py-1 text-[13px] text-[var(--muted)] transition-colors",
              "hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add subnote
          </button>
        </div>

        {subnotes.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Nest a related idea beneath this note — a worked example, a list of
            pitfalls, a follow-up.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5">
            {subnotes.map((sub) => (
              <li key={sub.id}>
                <Link
                  href={`/notes/${sub.id}`}
                  className="flex items-center gap-2 rounded-[var(--radius)] px-2 py-1.5 text-[15px] text-[var(--ink)] transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_6%,transparent)]"
                >
                  <CornerDownRight className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
                  <span className="truncate">{sub.title?.trim() || "Untitled note"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ===========================================================================
// Write / Read toggle — a quiet microlabel control, no chrome
// ===========================================================================

function ModeToggle({
  mode,
  onChange,
}: {
  mode: "write" | "read";
  onChange: (mode: "write" | "read") => void;
}) {
  return (
    <div
      role="group"
      aria-label="View mode"
      className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.2em]"
    >
      <ModeButton label="Write" active={mode === "write"} onClick={() => onChange("write")} />
      <span aria-hidden className="text-[var(--hairline)]">
        /
      </span>
      <ModeButton label="Read" active={mode === "read"} onClick={() => onChange("read")} />
    </div>
  );
}

function ModeButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-[var(--radius)] px-1.5 py-0.5 transition-colors",
        active ? "text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]",
      )}
    >
      {label}
    </button>
  );
}
