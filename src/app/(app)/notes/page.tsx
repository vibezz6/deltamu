import type { Metadata } from "next";
import Link from "next/link";
import { NotesWorkspace } from "@/features/notes/NotesWorkspace";
import { getNotesViewer, listNotes } from "@/features/notes/queries";

export const metadata: Metadata = {
  title: "Notes",
};

/**
 * /notes — signed-in attic. Not on the student nav. Unsigned visitors
 * get a calm door, not a fake preview editor.
 */
export default async function NotesPage() {
  const { signedIn } = await getNotesViewer();

  if (!signedIn) {
    return (
      <div className="max-w-xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Notes
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
          Notes stay on your account.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Study does not need them. Sign in if you want a place to write.
        </p>
        <p className="mt-8">
          <Link href="/dashboard" className="text-sm text-[var(--accent)] hover:underline">
            Continue
          </Link>
        </p>
      </div>
    );
  }

  const notes = await listNotes();
  return (
    <div className="max-w-3xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Notes
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Your notes
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        A calm place to think on paper — write, check things off, and drop in an
        image.
      </p>
      <div className="mt-8">
        <NotesWorkspace notes={notes} persist />
      </div>
    </div>
  );
}
