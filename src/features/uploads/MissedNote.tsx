"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/client";
import { loadMissedNote, saveMissedNote } from "@/features/notes/actions";
import { normalizeNoteText, shouldPersistMissedNote } from "@/features/uploads/missedNoteText";

interface Props {
  /** Lesson slug — the note is filed under this lesson when live. */
  lessonSlug: string;
  /** Optional lesson title, used as the saved note's title when live. */
  lessonTitle?: string;
  /** Whether the secondary "Attach your work" uploader is revealed (owned by the parent). */
  attachOpen: boolean;
  /** Toggle the uploader reveal. */
  onToggleAttach: () => void;
  className?: string;
}

type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * MissedNote — the calm, PRIMARY "What tripped you up?" surface at the foot of a
 * lesson. A single light textarea: a quick note to your future self about the
 * step that didn't click.
 *
 * Plug-in-ready, exactly like the uploader's gate:
 *  - UNCONFIGURED or SIGNED-OUT → the textarea holds the note in local state
 *    only. Nothing persists; nothing throws. A subtle line invites signing in.
 *  - CONFIGURED + SIGNED-IN → the note is loaded once and persisted on blur via
 *    an owner-only server action (one `notes` row + one text block, reusing the
 *    existing notes tables — no schema change). Idempotent per lesson, so a
 *    learner gets ONE tidy note, not a pile of duplicates.
 *
 * The single quiet "Attach your work" button reveals the existing private-bucket
 * uploader (owned by the parent), keeping photos a calm secondary affordance.
 */
export function MissedNote({
  lessonSlug,
  lessonTitle,
  attachOpen,
  onToggleAttach,
  className,
}: Props) {
  const configured = isSupabaseConfigured();
  const [signedIn, setSignedIn] = useState<boolean | null>(configured ? null : false);
  const [text, setText] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  // The saved note's id (when one exists), mirrored from noteIdRef into state so
  // the "open as a full note" link appears once there's something to open.
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);

  // Session memory: the note id we're editing + the last value we persisted
  // (normalized). Refs, not state — they never need to trigger a re-render.
  const noteIdRef = useRef<string | null>(null);
  const lastSavedRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);

  const canSave = configured && signedIn === true;

  // Resolve sign-in status once (configured only) — mirrors the uploader's gate.
  useEffect(() => {
    if (!configured) return;
    let active = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (active) setSignedIn(Boolean(data.user));
      })
      .catch(() => {
        if (active) setSignedIn(false);
      });
    return () => {
      active = false;
    };
  }, [configured]);

  // Load any existing reflection for this lesson once we know we can save, so the
  // textarea shows what's saved and editing updates it in place (no duplicates).
  useEffect(() => {
    if (!canSave) return;
    let active = true;
    void (async () => {
      const res = await loadMissedNote(lessonSlug);
      if (!active || !res.ok) return;
      noteIdRef.current = res.id;
      setSavedNoteId(res.id);
      if (res.text) {
        // Don't clobber anything the learner already typed while auth resolved;
        // their newer text wins and will update the loaded note on the next blur.
        setText((cur) => (cur.trim().length === 0 ? res.text : cur));
        lastSavedRef.current = normalizeNoteText(res.text);
      }
    })();
    return () => {
      active = false;
    };
  }, [canSave, lessonSlug]);

  // Persist on blur — a quiet, natural commit point. Offline/anonymous is a
  // local-only no-op; never throws.
  async function persist() {
    if (!canSave || inFlightRef.current) return;
    if (
      !shouldPersistMissedNote({
        current: text,
        lastSaved: lastSavedRef.current,
        hasNote: noteIdRef.current !== null,
      })
    ) {
      return;
    }

    inFlightRef.current = true;
    setSaveState("saving");
    const body = normalizeNoteText(text);
    const res = await saveMissedNote({
      lessonSlug,
      lessonTitle,
      text: body,
      noteId: noteIdRef.current,
    });
    inFlightRef.current = false;

    if (res.ok) {
      noteIdRef.current = res.id;
      setSavedNoteId(res.id);
      lastSavedRef.current = body;
      setSaveState("saved");
    } else {
      setSaveState("error");
    }
  }

  return (
    <Card variant="accent" density="roomy" className={cn("space-y-4", className)}>
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
          What tripped you up?
        </h3>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Optional — a quick note to your future self about the step that didn&apos;t click.
        </p>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (saveState !== "idle") setSaveState("idle");
        }}
        onBlur={persist}
        rows={3}
        placeholder="The step that didn't click…"
        className={cn(
          "w-full resize-y rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)]",
          "px-3 py-2 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)]",
          "outline-none transition-colors focus-visible:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)]",
        )}
      />

      {/* Save status — quiet, single line, only meaningful when live. */}
      {canSave && saveState === "saving" ? (
        <p className="text-[12.5px] leading-relaxed text-[var(--muted)]">Saving…</p>
      ) : null}
      {canSave && saveState === "saved" ? (
        <p role="status" className="flex items-center gap-1.5 text-[12.5px] text-[var(--accent)]">
          <Check aria-hidden className="h-3.5 w-3.5" /> Saved.
        </p>
      ) : null}
      {canSave && saveState === "error" ? (
        <p role="alert" className="text-[12.5px] leading-relaxed text-red-600 dark:text-red-400">
          That didn&apos;t save — check your connection and try again.
        </p>
      ) : null}
      {!canSave && normalizeNoteText(text).length > 0 ? (
        <p className="text-[12.5px] leading-relaxed text-[var(--muted)]">
          Sign in to keep this note — for now it stays on this device.
        </p>
      ) : null}

      {canSave && savedNoteId ? (
        <p className="text-[12.5px] leading-relaxed">
          <Link
            href={`/notes/${savedNoteId}`}
            className="text-[var(--accent)] underline-offset-4 hover:underline"
          >
            Open as a full note →
          </Link>
          <span className="ml-1 text-[var(--muted)]">(your reflection becomes the first block)</span>
        </p>
      ) : null}

      {/* Secondary: one quiet affordance to reveal the existing uploader. */}
      <div className="space-y-2.5 border-t border-[var(--hairline)] pt-3">
        <Button variant="ghost" size="sm" onClick={onToggleAttach} aria-expanded={attachOpen}>
          <Paperclip aria-hidden className="h-4 w-4" /> Attach your work
          <ChevronDown
            aria-hidden
            className={cn("h-3.5 w-3.5 transition-transform", attachOpen && "rotate-180")}
          />
        </Button>
        <p className="text-[11px] leading-relaxed text-[var(--muted)]">
          Only you can see your notes and uploads.
        </p>
      </div>
    </Card>
  );
}
