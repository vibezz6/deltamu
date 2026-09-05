import { Skeleton } from "@/components/ui/Skeleton";

/** Quiet skeleton for /dashboard while the owner's stats stream in. */
export default function DashboardLoading() {
  return (
    <div className="max-w-2xl" role="status" aria-label="Loading your progress">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-4 h-7 w-48" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <Skeleton className="mt-8 h-24 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="mt-6 h-4 w-64 max-w-full" />
    </div>
  );
}
