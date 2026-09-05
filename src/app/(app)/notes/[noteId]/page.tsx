import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteScreen } from "@/features/notes/NoteScreen";
import { getNoteWithBlocks, getNotesViewer } from "@/features/notes/queries";

interface NotePageProps {
  params: Promise<{ noteId: string }>;
}

export async function generateMetadata({ params }: NotePageProps): Promise<Metadata> {
  const { noteId } = await params;
  const { signedIn } = await getNotesViewer();
  if (!signedIn) return { title: "Note" };
  const note = await getNoteWithBlocks(noteId);
  return { title: note?.title?.trim() || "Note" };
}

/** /notes/[noteId] — signed-in attic only. */
export default async function NotePage({ params }: NotePageProps) {
  const { noteId } = await params;
  const { signedIn } = await getNotesViewer();
  if (!signedIn) notFound();

  const note = await getNoteWithBlocks(noteId);
  if (!note) notFound();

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
