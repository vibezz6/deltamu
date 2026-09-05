"use client";

import { useEffect, useState } from "react";
import { readProfile, writeProfile } from "@/features/prep/profile";

/** Who is studying on this device. Name only — tap to change. */
export function ProfileChip() {
  const [name, setName] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setName(readProfile().name);
  }, []);

  if (name === null) return null;

  if (editing) {
    return (
      <form
        className="flex shrink-0 items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setName(writeProfile(draft).name);
          setEditing(false);
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Profile name"
          placeholder={name}
          maxLength={40}
          className="h-9 w-32 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2 text-sm text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
        />
        <button
          type="submit"
          className="inline-flex h-9 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-3 text-sm font-medium text-[var(--accent-fg)]"
        >
          Save
        </button>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(name);
        setEditing(true);
      }}
      title="Change profile name"
      className="shrink-0 rounded-full border border-[var(--hairline)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
    >
      {name}
    </button>
  );
}
