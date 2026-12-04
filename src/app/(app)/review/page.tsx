import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@/features/stem/desk/desk.css";
import { getNotesViewer, getDueReviewDrill } from "@/features/notes/queries";
import {
  dueLocalReviews,
  LOCAL_REVIEW_COOKIE,
  parseLocalReview,
} from "@/features/stem/desk/localReview";
import { ReviewQueueClient } from "@/features/deltamu/ReviewQueueClient";
import { ReviewDrill } from "./ReviewDrill";
import { CaughtUp, DeviceReview } from "./DeviceReview";
import { prepDueItems, problemAnswerText, toDrillItems, type ReviewDrillItem } from "./drillModel";

export const metadata: Metadata = {
  title: "Review",
};

/**
 * /review — due problems only. Signed-in owners drill `review_items`;
 * unsigned visitors drill this-device misses. Nothing due → caught up.
 */
export default async function ReviewPage() {
  const { signedIn } = await getNotesViewer();

  let body;
  if (!signedIn) {
    const jar = await cookies();
    const queue = parseLocalReview(jar.get(LOCAL_REVIEW_COOKIE)?.value ?? null) ?? {
      v: 1 as const,
      items: [],
    };
    body = <DeviceReview initial={toDrillItems(prepDueItems(dueLocalReviews(queue)))} />;
  } else {
    const rows = await getDueReviewDrill();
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
  }

  return (
    <div className="mx-auto max-w-[40rem]">
      <ReviewQueueClient />
      {body}
    </div>
  );
}


