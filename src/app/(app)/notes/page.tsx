import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { NotesWorkspace } from "@/features/notes/NotesWorkspace";
import { getNotesViewer, listNotes } from "@/features/notes/queries";
import { demoNoteSummaries } from "@/features/notes/demo";

export const metadata: Metadata = {
  title: "Notes",
};

/**
 * /notes — the notes workspace home: one flat, newest-first list of your notes.
 *
 * - Configured + signed in: the owner's real notes (owner-only RLS). New note
 *   creates a real row.
 * - Everything else (unconfigured or signed out): the bundled sample note, so
 *   the workspace is fully screenshot-able offline. Clearly marked "connect to
 *   save your notes". Review lives at /review (one door).
 */
export default async function NotesPage() {
  const { signedIn } = await getNotesViewer();

  if (!signedIn) {
    return <Workspace persist={false} notes={demoNoteSummaries()} preview />;
  }

  const notes = await listNotes();
  return <Workspace persist notes={notes} preview={false} />;
}

function Workspace({
  persist,
  notes,
  preview,
}: {
  persist: boolean;
  notes: Awaited<ReturnType<typeof listNotes>>;
  preview: boolean;
}) {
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
        <NotesWorkspace notes={notes} persist={persist} />
      </div>

      {preview ? <PreviewNote /> : null}

      <p className="mt-8 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        {persist ? "Saved to your account" : "Preview · connect to save your notes"} ·{" "}
        <Link href="/review" className="text-[var(--accent)] hover:underline">
          Open review
        </Link>
      </p>
    </div>
  );
}

function PreviewNote() {
  return (
    <Card variant="quiet" density="roomy" className="mt-8 space-y-2">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        A preview workspace
      </p>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        This sample note lives in your browser only — open it to try the editor.
        Connect a Supabase project and sign in to save your notes and images
        privately. The steps live in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">SETUP.md</code>.
      </p>
    </Card>
  );
}
