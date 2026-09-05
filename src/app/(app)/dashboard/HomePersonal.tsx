"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readNotes, readPins, type StudyNote, type StudyPin } from "@/features/prep/study";

/** Last few notes, visible on the home so writing stays seen. */
export function HomeNotes() {
  const [notes, setNotes] = useState<StudyNote[] | null>(null);

  useEffect(() => {
    setNotes(readNotes().slice(0, 3));
  }, []);

  return (
    <section aria-labelledby="home-notes-heading" className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="home-notes-heading" className="text-base font-medium text-[var(--ink)]">
          Recent notes
        </h2>
        <Link href="/notebook" className="text-[13px] text-[var(--muted)] hover:text-[var(--ink)]">
          Notebook
        </Link>
      </div>
      {notes === null ? (
        <p className="mt-3 text-sm text-[var(--muted)]">…</p>
      ) : notes.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Nothing yet — finish a sitting, then jot the line you want to keep.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {notes.map((note) => (
            <li
              key={note.id}
              className="truncate rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              {note.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Pinned sittings and notes, one tap back. */
export function HomePins() {
  const [pins, setPins] = useState<StudyPin[] | null>(null);

  useEffect(() => {
    setPins(readPins().slice(0, 4));
  }, []);

  if (pins !== null && pins.length === 0) return null;

  return (
    <section aria-labelledby="home-pins-heading" className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="home-pins-heading" className="text-base font-medium text-[var(--ink)]">
          Pinned
        </h2>
        <Link href="/pins" className="text-[13px] text-[var(--muted)] hover:text-[var(--ink)]">
          All pins
        </Link>
      </div>
      {pins === null ? (
        <p className="mt-3 text-sm text-[var(--muted)]">…</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {pins.map((pin) => (
            <li key={pin.id}>
              {pin.kind === "sitting" && pin.slug ? (
                <Link
                  href={`/learn/${pin.slug}`}
                  className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                >
                  {pin.title}
                </Link>
              ) : (
                <span className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--muted)]">
                  {pin.title}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
