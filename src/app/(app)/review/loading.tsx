import { Skeleton } from "@/components/ui/Skeleton";

/** Quiet skeleton for /review while due items + recent notes stream in. */
export default function ReviewLoading() {
  return (
    <div className="max-w-2xl" role="status" aria-label="Loading review">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-4 h-7 w-40" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <Skeleton className="mt-8 h-40 w-full rounded-[var(--radius-lg)]" />
      <div className="mt-6 space-y-3">
        <Skeleton className="h-14 w-full rounded-[var(--radius-lg)]" />
        <Skeleton className="h-14 w-full rounded-[var(--radius-lg)]" />
      </div>
    </div>
  );
}
