import { Skeleton } from "@/components/ui/Skeleton";

/** Quiet skeleton for the /learn catalog while topics + lessons stream in. */
export default function LearnLoading() {
  return (
    <div role="status" aria-label="Loading lessons">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-7 w-40" />
      <div className="mt-8 space-y-8">
        {[0, 1].map((section) => (
          <div key={section}>
            <Skeleton className="h-5 w-52" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-16 w-full rounded-[var(--radius-lg)]" />
              <Skeleton className="h-16 w-full rounded-[var(--radius-lg)]" />
              <Skeleton className="h-16 w-full rounded-[var(--radius-lg)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
