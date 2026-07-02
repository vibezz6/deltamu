import { cn } from "@/lib/cn";

/**
 * Skeleton — a quiet hairline loading block for route-level loading states.
 * A soft pulse that respects prefers-reduced-motion (motion-reduce stills it).
 * Always aria-hidden: the wrapping container should carry role=\"status\" with
 * an aria-label describing what is loading.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-[var(--radius)] bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] motion-reduce:animate-none",
        className,
      )}
    />
  );
}
