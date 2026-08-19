import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ReviewPanel } from "@/features/notes/ReviewPanel";
import "@/features/stem/desk/desk.css";
import {
  getNotesViewer,
  getDueReviewDrill,
  getReviewSnapshot,
  type ReviewSnapshot,
} from "@/features/notes/queries";
import { demoReviewSnapshot } from "@/features/notes/demo";
import { getSampleLessons } from "@/features/stem/sampleLessons";
import { ReviewDrill } from "./ReviewDrill";
import { MathText } from "@/features/stem/desk/StemMath";
import { problemAnswerText, type ReviewDrillItem } from "./drillModel";

export const metadata: Metadata = {
  title: "Review",
};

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
    <div className="mx-auto max-w-[40rem]">
      {body}

      <div className="mt-14">
        <ReviewPanel snapshot={snapshot} showDue={false} />
      </div>
    </div>
  );
}

/** Signed in, nothing due — a calm, complete "caught up" state. */
function CaughtUp() {
  return (
    <div className="desk-body desk-close">
      <p className="desk-kicker">Review</p>
      <h1 className="text-[1.5rem] font-semibold tracking-tight">Nothing due.</h1>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-[var(--muted)]">
        Misses you mark still-shaky come back here when they&rsquo;re due.
      </p>
      <div className="desk-actions">
        <Link
          href="/dashboard"
          className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
        >
          Continue
        </Link>
      </div>
    </div>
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
    <div className="desk-body">
      <div className="desk-top">
        <p className="desk-kicker">Review</p>
        <span className="desk-count">1 / 1</span>
      </div>
      {sample ? <p className="mt-6 text-sm text-[var(--muted)]">{sample.title}</p> : null}
      <p className="desk-stem mt-3" data-testid="desk-stem">
        <MathText text={prompt} />
      </p>
      <p className="desk-hint">Work this on paper, then check.</p>
      <div className="desk-why">
        <div className="desk-why-label">Why</div>
        <p className="desk-solution">
          <MathText text={answer} />
        </p>
        <p className="desk-explain">
          <MathText text={explanation} />
        </p>
      </div>
      <p className="mt-8 text-sm text-[var(--muted)]">
        Preview — sign in and shaky Prove-It misses land here when they&rsquo;re due.
      </p>
    </div>
  );
}
