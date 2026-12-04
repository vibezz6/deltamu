"use client";

interface MathKeypadProps {
  onInsert: (token: string) => void;
}

const KEYS: ReadonlyArray<{ label: string; token: string; ariaLabel: string }> = [
  { label: "+", token: " + ", ariaLabel: "Insert plus sign" },
  { label: "−", token: "-", ariaLabel: "Insert minus sign" },
  { label: "/", token: "/", ariaLabel: "Insert fraction slash" },
  { label: ".", token: ".", ariaLabel: "Insert decimal point" },
  { label: "x", token: "x", ariaLabel: "Insert variable x" },
  { label: ">", token: " > ", ariaLabel: "Insert greater than" },
  { label: "<", token: " < ", ariaLabel: "Insert less than" },
  { label: "≥", token: " >= ", ariaLabel: "Insert greater than or equal" },
  { label: "≤", token: " <= ", ariaLabel: "Insert less than or equal" },
];

/**
 * Slim helper bar for typing fractions, negatives, variables, and inequalities
 * cleanly on desktop or mobile without fighting symbol keys.
 */
export function MathKeypad({ onInsert }: MathKeypadProps) {
  return (
    <div
      role="group"
      aria-label="Math symbols"
      className="flex flex-wrap items-center gap-1.5"
    >
      {KEYS.map((k) => (
        <button
          key={k.label}
          type="button"
          onClick={() => onInsert(k.token)}
          aria-label={k.ariaLabel}
          className="inline-flex h-9 min-w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 font-mono text-sm text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          {k.label}
        </button>
      ))}
    </div>
  );
}
