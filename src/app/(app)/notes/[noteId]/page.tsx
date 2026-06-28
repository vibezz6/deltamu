import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteScreen } from "@/features/notes/NoteScreen";
import { getNoteWithBlocks, getNotesViewer } from "@/features/notes/queries";
import { demoNoteById } from "@/features/notes/demo";

interface NotePageProps {
  params: Promise<{ noteId: string }>;
}

export async function generateMetadata({ params }: NotePageProps): Promise<Metadata> {
  const { noteId } = await params;

  const demo = demoNoteById(noteId);
  if (demo) return { title: demo.title?.trim() || "Note" };

  const { signedIn } = await getNotesViewer();
  if (!signedIn) return { title: "Note" };

  const note = await getNoteWithBlocks(noteId);
  return { title: note?.title?.trim() || "Note" };
}

/**
 * /notes/[noteId] — a single note: editable title, block editor, and subnotes.
 *
 * - Demo ids (offline preview): render the bundled sample note / subnote in
 *   local state — the full editor, every block type, no backend.
 * - Configured + signed in: load the owner's note with its ordered blocks
 *   (image blocks resolved to signed URLs) and its subnotes; 404 when the note
 *   isn't theirs.
 * - Unconfigured / signed out on a non-demo id: fall back to the demo note so
 *   the route is never a dead end.
 */
export default async function NotePage({ params }: NotePageProps) {
  const { noteId } = await params;

  const { signedIn } = await getNotesViewer();

  // Live note for a signed-in owner.
  if (signedIn) {
    const note = await getNoteWithBlocks(noteId);
    if (note) {
      const parent = note.parentNoteId;
      return (
        <NoteScreen
          note={note}
          persist
          backHref={parent ? `/notes/${parent}` : "/notes"}
          backLabel={parent ? "Back to parent note" : "All notes"}
        />
      );
    }
    // Not found among the owner's notes — but a demo id can still preview.
    const demo = demoNoteById(noteId);
    if (!demo) notFound();
    return renderDemo(demo);
  }

  // Offline / signed out: the demo note (or the canonical demo note for any id).
  const demo = demoNoteById(noteId) ?? demoNoteById("demo-note");
  if (!demo) notFound();
  return renderDemo(demo);
}

function renderDemo(note: NonNullable<ReturnType<typeof demoNoteById>>) {
  const parent = note.parentNoteId;
  return (
    <NoteScreen
      note={note}
      persist={false}
      backHref={parent ? `/notes/${parent}` : "/notes"}
      backLabel={parent ? "Back to parent note" : "All notes"}
    />
  );
}
