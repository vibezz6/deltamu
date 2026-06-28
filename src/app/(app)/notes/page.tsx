import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { NotesWorkspace } from "@/features/notes/NotesWorkspace";
import { ReviewPanel } from "@/features/notes/ReviewPanel";
import {
  getNotesViewer,
  getReviewSnapshot,
  listNotebooks,
  listNotes,
} from "@/features/notes/queries";
import {
  demoNoteSummaries,
  demoNotebook,
  demoReviewSnapshot,
} from "@/features/notes/demo";

export const metadata: Metadata = {
  title: "Notes",
};

/**
 * /notes — the notes workspace home.
 *
 * - Configured + signed in: the owner's real notebooks + notes (owner-only RLS),
 *   with a live review panel. New note / notebook create real rows.
 * - Everything else (unconfigured or signed out): the bundled demo notebook +
 *   sample note and a gentle review preview, so the workspace is fully
 *   screenshot-able offline. Clearly marked "Connect to save your notes".
 */
export default async function NotesPage() {
  const { signedIn } = await getNotesViewer();

  if (!signedIn) {
    return (
      <Workspace
        persist={false}
        notebooks={[demoNotebook]}
        notes={demoNoteSummaries()}
        review={demoReviewSnapshot()}
        preview
      />
    );
  }

  const [notebooks, notes, review] = await Promise.all([
    listNotebooks(),
    listNotes(),
    getReviewSnapshot(),
  ]);

  return (
    <Workspace persist notebooks={notebooks} notes={notes} review={review} preview={false} />
  );
}

function Workspace({
  persist,
  notebooks,
  notes,
  review,
  preview,
}: {
  persist: boolean;
  notebooks: Awaited<ReturnType<typeof listNotebooks>>;
  notes: Awaited<ReturnType<typeof listNotes>>;
  review: Awaited<ReturnType<typeof getReviewSnapshot>>;
  preview: boolean;
}) {
  return (
    <div className="max-w-3xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Notes
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Your notebooks
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        A calm place to think on paper — write, check things off, drop in an
        image, and nest a follow-up beneath any note.
      </p>

      <div className="mt-8">
        <NotesWorkspace notebooks={notebooks} notes={notes} persist={persist} />
      </div>

      {preview ? <PreviewNote /> : null}

      <div className="mt-12">
        <ReviewPanel snapshot={review} />
      </div>

      <p className="mt-8 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        {persist ? "Saved to your account" : "Preview · connect to save your notes"} ·{" "}
        <Link href="/notes/review" className="text-[var(--accent)] hover:underline">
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
        This sample notebook lives in your browser only — open the note to try
        the editor. Connect a Supabase project and sign in to save notebooks,
        notes, and images privately. The steps live in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">SETUP.md</code>.
      </p>
    </Card>
  );
}
