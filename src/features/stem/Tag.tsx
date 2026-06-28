import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Size = "sm" | "md";
type Tone = "mono" | "accent";

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  size?: Size;
  tone?: Tone;
}

/**
 * Tag — a small uppercase mono label (e.g. "MATH TRACK"). A trimmed port of the
 * Vite app's Tag, re-themed for Ink & Paper.
 */
export function Tag({ className, size = "sm", tone = "mono", ...props }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-mono uppercase tracking-[0.12em]",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
        tone === "accent"
          ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent)]"
          : "border-[var(--rule-strong)] text-[var(--text-subtle)]",
        className,
      )}
      {...props}
    />
  );
}
