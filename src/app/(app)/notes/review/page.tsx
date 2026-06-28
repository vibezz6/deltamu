import type { Metadata } from "next";
import Link from "next/link";
import { ReviewPanel } from "@/features/notes/ReviewPanel";
import { getNotesViewer, getReviewSnapshot } from "@/features/notes/queries";
import { demoReviewSnapshot } from "@/features/notes/demo";

export const metadata: Metadata = {
  title: "Review",
};

/**
 * /notes/review — a calm, standalone review mode. Resurfaces recent notes, due
 * SRS items, and recent mistakes (owner-only when live; a gentle preview
 * offline). Light and encouraging, never a quiz.
 */
export default async function ReviewPage() {
  const { signedIn } = await getNotesViewer();
  const snapshot = signedIn ? await getReviewSnapshot() : demoReviewSnapshot();

  return (
    <div className="max-w-2xl">
      <Link
        href="/notes"
        className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
      >
        ← All notes
      </Link>

      <div className="mt-6">
        <ReviewPanel snapshot={snapshot} variant="full" />
      </div>
    </div>
  );
}
