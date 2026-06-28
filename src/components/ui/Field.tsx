"use client";

import { useId } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  className?: string;
  /** Render-prop child receives the generated id so the control is wired up. */
  children: (id: string) => ReactNode;
}

/**
 * Field — label + optional hint/error wrapping a render-prop control.
 * The mono uppercase label keeps forms reading like an instrument panel.
 */
export function Field({
  label,
  hint,
  error,
  htmlFor,
  required,
  className,
  children,
}: FieldProps) {
  const auto = useId();
  const id = htmlFor ?? auto;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={id}
        className={cn(
          "block font-mono text-[11px] uppercase tracking-wide",
          error ? "text-red-600 dark:text-red-400" : "text-[var(--muted)]",
        )}
      >
        <span>{label}</span>
        {required ? (
          <span aria-hidden className="ml-0.5 text-[var(--accent)]">
            *
          </span>
        ) : null}
      </label>
      <div className="min-w-0">
        {children(id)}
        {hint && !error ? (
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{hint}</p>
        ) : null}
        {error ? (
          <p className="mt-1 text-xs leading-relaxed text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

const controlBase =
  "w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)] outline-none transition-colors focus:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)]";

const sizeClass = {
  sm: "min-h-9 px-2.5 py-1.5 text-[13px]",
  md: "min-h-10 px-3 py-2 text-sm",
  lg: "min-h-11 px-3.5 py-2.5 text-[15px]",
} as const;

interface ControlExtras {
  fieldSize?: keyof typeof sizeClass;
  invalid?: boolean;
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & ControlExtras;
export function Input({ className, fieldSize = "md", invalid, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        sizeClass[fieldSize],
        invalid && "border-red-500",
        className,
      )}
      {...props}
    />
  );
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };
export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        "min-h-28 resize-y px-3 py-2",
        invalid && "border-red-500",
        className,
      )}
      {...props}
    />
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & ControlExtras;
export function Select({ className, fieldSize = "md", invalid, children, ...props }: SelectProps) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        sizeClass[fieldSize],
        invalid && "border-red-500",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
