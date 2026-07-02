import { Skeleton } from "@/components/ui/Skeleton";

/** Quiet skeleton for /notes while the owner's notes stream in. */
export default function NotesLoading() {
  return (
    <div role="status" aria-label="Loading your notes">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-4 h-7 w-36" />
      <div className="mt-8 space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-16 w-full rounded-[var(--radius-lg)]" />
        ))}
      </div>
    </div>
  );
}
