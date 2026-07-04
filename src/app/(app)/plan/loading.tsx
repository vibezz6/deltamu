import { Skeleton } from "@/components/ui/Skeleton";

/** Quiet skeleton for /plan while the owner's skill map streams in. */
export default function PlanLoading() {
  return (
    <div className="max-w-2xl" role="status" aria-label="Loading your plan">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-4 h-7 w-44" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <div className="mt-8 space-y-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <Skeleton key={row} className="h-14 w-full rounded-[var(--radius-lg)]" />
        ))}
      </div>
    </div>
  );
}
