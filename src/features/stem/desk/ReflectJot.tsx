"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { saveNote } from "@/features/prep/study";

/**
 * Post-check reflect jot: answer the reflect prompt right on the close
 * screen and keep it tagged to this sitting. Not a desk step — the sitting
 * is already done when this renders.
 */
export function ReflectJot({ slug }: { slug: string }) {
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <p className="text-sm text-[var(--muted)]" aria-live="polite">
        Saved to the notebook.{" "}
        <button
          type="button"
          onClick={() => setSaved(false)}
          className="underline underline-offset-4 hover:text-[var(--ink)]"
        >
          Write another
        </button>
      </p>
    );
  }

  return (
    <div className="mt-3">
      <label
        htmlFor="reflect-jot"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]"
      >
        Jot the reflect
      </label>
      <textarea
        id="reflect-jot"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        rows={2}
        placeholder="One sentence…"
        className="mt-2 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
      />
      <div className="mt-2">
        <Button
          size="sm"
          disabled={!draft.trim()}
          onClick={() => {
            saveNote(draft.trim(), slug);
            setDraft("");
            setSaved(true);
          }}
        >
          Save to notebook
        </Button>
      </div>
    </div>
  );
}
