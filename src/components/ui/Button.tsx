"use client";

/**
 * Button roles — primary = the one action (Continue, Next, Start),
 * secondary = calm alternative (Lessons, Done), ghost = quiet text
 * action (Sign out, menu). Never two primaries side by side.
 */
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const sizeClass: Record<Size, string> = {
  sm: "min-h-10 px-3.5 py-2 text-[13px]",
  md: "min-h-11 px-4 py-2 text-sm",
  lg: "min-h-11 px-5 py-2.5 text-[15px]",
};

const variantClass: Record<Variant, string> = {
  primary:
    "border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] hover:border-[var(--accent-hover)]",
  secondary:
    "border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
  ghost:
    "border border-transparent text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)]",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius)] font-medium transition-colors",
        "outline-none focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] disabled:hover:border-[var(--hairline)] disabled:hover:bg-[var(--disabled-bg)] disabled:hover:text-[var(--disabled-fg)]",
        sizeClass[size],
        variantClass[variant],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent opacity-70"
        />
      ) : null}
      {children}
    </button>
  );
}
