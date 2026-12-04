"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ReviewDrill } from "./ReviewDrill";
import { prepDueItems, toDrillItems, type ReviewDrillItem } from "./drillModel";
import {
  dueLocalReviews,
  readLocalReview,
  recordLocalVerdict,
} from "@/features/stem/desk/localReview";

export function DeviceReview({
  initial,
  hideEmpty = false,
}: {
  initial: ReviewDrillItem[];
  hideEmpty?: boolean;
}) {
  const [items, setItems] = useState(initial);

  useEffect(() => {
    if (initial.length > 0) return;
    setItems(toDrillItems(prepDueItems(dueLocalReviews(readLocalReview()))));
  }, [initial.length]);

  if (items.length === 0) return hideEmpty ? null : <CaughtUp />;

  return (
    <ReviewDrill
      items={items}
      onVerdict={async (id, understood) => {
        recordLocalVerdict(id, understood);
        return { ok: true };
      }}
    />
  );
}

export function CaughtUp() {
  return (
    <div className="desk-body desk-close">
      <p className="desk-kicker">Review</p>
      <h1 className="text-[1.5rem] font-semibold tracking-tight">Nothing due.</h1>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-[var(--muted)]">
        Misses you mark still-shaky come back here when they&rsquo;re due.
      </p>
      <div className="desk-actions">
        <Link
          href="/today"
          className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
        >
          Open Today
        </Link>
        <Link
          href="/learn"
          className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
        >
          Track A
        </Link>
      </div>
    </div>
  );
}
