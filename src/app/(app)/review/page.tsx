import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { ReviewPanel } from "@/features/notes/ReviewPanel";
import "@/features/stem/desk/desk.css";
import {
  getNotesViewer,
  getDueReviewDrill,
  getReviewSnapshot,
  type ReviewSnapshot,
} from "@/features/notes/queries";
import { demoReviewSnapshot } from "@/features/notes/demo";
import {
  dueLocalReviews,
  LOCAL_REVIEW_COOKIE,
  parseLocalReview,
} from "@/features/stem/desk/localReview";
import { ReviewDrill } from "./ReviewDrill";
import { CaughtUp, DeviceReview } from "./DeviceReview";
import { problemAnswerText, toDrillItems, type ReviewDrillItem } from "./drillModel";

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
 * - Unconfigured / signed out: this-device misses from the review cookie /
 *   localStorage run the same drill. Nothing due → caught up. No fake preview.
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
    const jar = await cookies();
    const queue = parseLocalReview(jar.get(LOCAL_REVIEW_COOKIE)?.value ?? null) ?? {
      v: 1 as const,
      items: [],
    };
    body = <DeviceReview initial={toDrillItems(dueLocalReviews(queue))} />;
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


