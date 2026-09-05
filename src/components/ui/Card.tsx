import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Card roles — keep three, each with one job:
 * default = bordered surface (lesson rows), accent = default + left
 * accent bar (the one Continue / next action), quiet = borderless
 * calm note (empty states only).
 */
type Variant = "default" | "accent" | "quiet";
type Density = "compact" | "normal" | "roomy";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: Variant;
  density?: Density;
  /** Subtle lift on hover — use for interactive cards (links, buttons). */
  interactive?: boolean;
}

const variantClass: Record<Variant, string> = {
  default: "border-[var(--hairline)] bg-[var(--surface)]",
  accent: "border-[var(--hairline)] border-l-2 border-l-[var(--accent)] bg-[var(--surface)]",
  quiet: "border-transparent bg-transparent",
};

const densityClass: Record<Density, string> = {
  compact: "p-4",
  normal: "p-5 md:p-6",
  roomy: "p-6 md:p-8",
};

export function Card({
  className,
  variant = "default",
  density = "normal",
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] border",
        variantClass[variant],
        densityClass[density],
        interactive &&
          "transition-colors duration-150 hover:border-[var(--accent)]",
        className,
      )}
      {...props}
    />
  );
}
