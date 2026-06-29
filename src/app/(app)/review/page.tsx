import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ReviewPanel } from "@/features/notes/ReviewPanel";
import {
  getNotesViewer,
  getDueReviewDrill,
  getReviewSnapshot,
  type ReviewSnapshot,
} from "@/features/notes/queries";
import { demoReviewSnapshot } from "@/features/notes/demo";
import { getSampleLessons } from "@/features/stem/sampleLessons";
import { ReviewDrill } from "./ReviewDrill";
import { problemAnswerText, type ReviewDrillItem } from "./drillModel";

export const metadata: Metadata = {
  title: "Review",
};

const MICROLABEL = "font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]";

/**
 * /review — the single review home (one door for note-reviewing).
 *
 * - Configured + signed in: the owner's due `review_items` run as a real drill —
 *   reveal, then "Understood / Still shaky" reschedules each on the SRS ladder;
 *   no due items → a calm "you're caught up" state. Below the drill, a calm
 *   snapshot resurfaces recent notes + recent slips (due items are the drill's
 *   job, so the panel suppresses its due section).
 * - Unconfigured / signed out: a gentle, non-interactive preview built from the
 *   bundled sample lesson + demo snapshot, so the page renders (HTTP 200) and
 *   screenshots offline.
 *
 * Calm and encouraging — a second look, never a test, never a streak to defend.
 */
export default async function ReviewPage() {
  const { signedIn } = await getNotesViewer();

  // The active drill (due items) and the calm "what you've been working on"
  // snapshot are resolved together so /review is the one review surface.
  let body: ReactNode;
  let snapshot: ReviewSnapshot;
  if (!signedIn) {
    body = <ReviewPreview />;
    snapshot = demoReviewSnapshot();
  } else {
    const [rows, snap] = await Promise.all([getDueReviewDrill(), getReviewSnapshot()]);
    const items: ReviewDrillItem[] = rows.map((r) => ({
      reviewItemId: r.reviewItemId,
      problemId: r.problemId,
      lessonTitle: r.lessonTitle,
      prompt: r.prompt,
      answerText: problemAnswerText(r.choices, r.answer),
      explanation: r.explanation,
      streak: r.streak,
    }));
    body = items.length > 0 ? <ReviewDrill items={items} /> : <CaughtUp />;
    snapshot = snap;
  }

  return (
    <div className="max-w-2xl">
      <p className={MICROLABEL}>Review</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        A second look
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        A few things worth revisiting, one at a time. Work each on paper, then check
        yourself — what you understand pushes further out; what&rsquo;s still shaky
        comes back tomorrow.
      </p>

      <div className="mt-8">{body}</div>

      {/* Recent notes + recent slips — due items are handled by the drill above. */}
      <div className="mt-12">
        <ReviewPanel snapshot={snapshot} showDue={false} />
      </div>
    </div>
  );
}

/** Signed in, nothing due — a calm, complete "caught up" state. */
function CaughtUp() {
  return (
    <Card variant="quiet" density="roomy" className="space-y-3">
      <p className={MICROLABEL}>Review</p>
      <h2 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
        Nothing due — you&rsquo;re caught up.
      </h2>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        As you work through lessons, the spots you mark &ldquo;still shaky&rdquo;
        land here when they&rsquo;re due for a second look. Nothing waiting right now.
      </p>
      <div className="flex flex-wrap gap-4 pt-1">
        <Link
          href="/learn"
          className="text-sm text-[var(--accent)] underline-offset-4 hover:underline"
        >
          Start a lesson
        </Link>
        <Link
          href="/dashboard"
          className="text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
        >
          Back to dashboard
        </Link>
      </div>
    </Card>
  );
}

/** Unconfigured / signed-out preview — a static sample of the drill, never live. */
function ReviewPreview() {
  const sample = getSampleLessons()[0];
  const q = sample?.quiz[0];
  const prompt = q?.q ?? "| -9 | equals?";
  const answer = q ? (q.options[q.correct] ?? "9") : "9";
  const explanation = q?.explain ?? "Absolute value is distance from zero: 9.";

  return (
    <div className="space-y-6">
      <Card density="roomy" className="space-y-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className={MICROLABEL}>Review · 1 of 2</p>
          {sample ? (
            <span className="min-w-0 truncate text-xs text-[var(--muted)]">{sample.title}</span>
          ) : null}
        </div>
        <p className="text-lg font-medium leading-relaxed text-[var(--ink)]">{prompt}</p>
        <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-4">
          <p className={MICROLABEL}>Answer</p>
          <p className="mt-1.5 font-mono text-[15px] text-[var(--ink)]">{answer}</p>
        </div>
        <p className="text-sm leading-relaxed text-[var(--muted)]">{explanation}</p>
        <div className="space-y-2 border-t border-[var(--hairline)] pt-4">
          <p className="text-sm text-[var(--muted)]">How did that land?</p>
          <div className="flex gap-2">
            <span className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] opacity-60">
              Understood
            </span>
            <span className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--muted)] opacity-60">
              Still shaky
            </span>
          </div>
        </div>
      </Card>

      <Card variant="quiet" density="roomy" className="space-y-2">
        <p className={MICROLABEL}>A preview</p>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          This is a sample of the review drill. Connect a Supabase project and sign
          in, and the items you mark &ldquo;still shaky&rdquo; in a lesson will show
          up here when they&rsquo;re due. The steps live in{" "}
          <code className="font-mono text-[0.85em] text-[var(--ink)]">SETUP.md</code>.
        </p>
      </Card>
    </div>
  );
}
