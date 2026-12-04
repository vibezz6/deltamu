import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import "@/features/stem/desk/desk.css";
import { getNotesViewer, getDueReviewDrill } from "@/features/notes/queries";
import {
  dueLocalReviews,
  LOCAL_REVIEW_COOKIE,
  parseLocalReview,
} from "@/features/stem/desk/localReview";
import { ReviewQueueClient } from "@/features/deltamu/ReviewQueueClient";
import { ReviewDrill } from "./ReviewDrill";
import { DeviceReview } from "./DeviceReview";
import { prepDueItems, problemAnswerText, toDrillItems, type ReviewDrillItem } from "./drillModel";

export const metadata: Metadata = {
  title: "Review",
};

/**
 * /review — due problems only. Renders DeltaMu's instant client queue first and
 * streams legacy Track A review items underneath without blocking navigation.
 */
export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-[40rem]">
      <ReviewQueueClient />
      <Suspense fallback={null}>
        <LegacyReviewSection />
      </Suspense>
    </div>
  );
}

async function LegacyReviewSection() {
  const { signedIn } = await getNotesViewer();

  if (!signedIn) {
    const jar = await cookies();
    const queue = parseLocalReview(jar.get(LOCAL_REVIEW_COOKIE)?.value ?? null) ?? {
      v: 1 as const,
      items: [],
    };
    return (
      <DeviceReview
        initial={toDrillItems(prepDueItems(dueLocalReviews(queue)))}
        hideEmpty
      />
    );
  }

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

  return items.length > 0 ? <ReviewDrill items={items} /> : null;
}
