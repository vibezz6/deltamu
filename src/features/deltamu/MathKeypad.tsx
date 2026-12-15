"use client";

import { useState } from "react";

export type MathKeypadMode = "arithmetic" | "algebra" | "full";

interface MathKeypadProps {
  onInsert: (token: string, cursorOffset?: number) => void;
  onBackspace: () => void;
  tier?: number;
  /** Optional context filter: `"arithmetic"` shows a compact operator row for simple numeric drills. */
  mode?: MathKeypadMode;
  /** Manual override. `null` follows the tier default. */
  pinned?: boolean | null;
  onPinnedChange?: (pinned: boolean | null) => void;
}

interface KeySpec {
  label: string;
  token: string;
  ariaLabel: string;
  cursorOffset?: number;
}

const KEY_CLASS =
  "tabular inline-flex min-h-11 min-w-10 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-sm text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-2)] active:bg-[var(--accent-soft)] focus-visible:shadow-[var(--focus-ring)] sm:min-w-11";

const ARITHMETIC_KEYS: readonly KeySpec[] = [
  { label: "+", token: " + ", ariaLabel: "Insert plus sign" },
  { label: "−", token: "-", ariaLabel: "Insert minus sign" },
  { label: "/", token: "/", ariaLabel: "Insert fraction slash" },
  { label: ".", token: ".", ariaLabel: "Insert decimal point" },
  { label: "(", token: "()", ariaLabel: "Insert parentheses", cursorOffset: 1 },
  { label: ")", token: ")", ariaLabel: "Insert closing parenthesis" },
];

const BASE_KEYS: readonly KeySpec[] = [
  ...ARITHMETIC_KEYS,
  { label: "x", token: "x", ariaLabel: "Insert variable x" },
  { label: "^", token: "^", ariaLabel: "Insert exponent" },
  { label: "√", token: "√()", ariaLabel: "Insert square root", cursorOffset: 2 },
  { label: "π", token: "π", ariaLabel: "Insert pi" },
  { label: ">", token: " > ", ariaLabel: "Insert greater than" },
  { label: "<", token: " < ", ariaLabel: "Insert less than" },
  { label: "≥", token: " >= ", ariaLabel: "Insert greater than or equal" },
  { label: "≤", token: " <= ", ariaLabel: "Insert less than or equal" },
];

const FUNCTION_KEYS: readonly KeySpec[] = [
  { label: "sin", token: "sin()", ariaLabel: "Insert sine", cursorOffset: 4 },
  { label: "cos", token: "cos()", ariaLabel: "Insert cosine", cursorOffset: 4 },
  { label: "tan", token: "tan()", ariaLabel: "Insert tangent", cursorOffset: 4 },
  { label: "ln", token: "ln()", ariaLabel: "Insert natural log", cursorOffset: 3 },
  { label: "log", token: "log()", ariaLabel: "Insert logarithm", cursorOffset: 4 },
  { label: "e^", token: "e^()", ariaLabel: "Insert exponential", cursorOffset: 3 },
  { label: "^()", token: "^()", ariaLabel: "Insert parenthesized exponent", cursorOffset: 2 },
  { label: "| |", token: "||", ariaLabel: "Insert absolute value", cursorOffset: 1 },
  { label: "∞", token: "∞", ariaLabel: "Insert infinity" },
  { label: "i", token: "i", ariaLabel: "Insert imaginary unit" },
  { label: ",", token: ",", ariaLabel: "Insert comma" },
  { label: "±", token: "±", ariaLabel: "Insert plus-minus" },
];

function preventFocusLoss(event: { preventDefault: () => void }) {
  event.preventDefault();
}

function insertKey(onInsert: MathKeypadProps["onInsert"], key: KeySpec) {
  if (key.cursorOffset === undefined) onInsert(key.token);
  else onInsert(key.token, key.cursorOffset);
}

/**
 * Context-aware helper bar for arithmetic operators, algebra symbols, and upper-math functions.
 * Simple arithmetic drills can pass `mode="arithmetic"` to show only a compact operator row.
 * Tiers 7–10 open the function row by default; a manual toggle sticks across problems.
 */
export function MathKeypad({
  onInsert,
  onBackspace,
  tier,
  mode,
  pinned: pinnedProp,
  onPinnedChange,
}: MathKeypadProps) {
  const [pinnedState, setPinnedState] = useState<boolean | null>(null);
  const controlled = pinnedProp !== undefined;
  const pinned = controlled ? pinnedProp : pinnedState;
  const isArithmeticOnly = mode === "arithmetic";
  const open = !isArithmeticOnly && (pinned ?? (mode === "full" || (tier ?? 0) >= 7));
  const keys = isArithmeticOnly ? ARITHMETIC_KEYS : BASE_KEYS;

  const toggle = () => {
    const next = !open;
    if (onPinnedChange) onPinnedChange(next);
    if (!controlled) setPinnedState(next);
  };

  return (
    <div
      role="group"
      aria-label="Math symbols"
      className={
        isArithmeticOnly
          ? "flex max-w-full flex-wrap items-center justify-center gap-1.5"
          : "flex max-w-full flex-wrap items-center gap-1.5"
      }
    >
      {keys.map((key) => (
        <button
          key={key.ariaLabel}
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={() => insertKey(onInsert, key)}
          aria-label={key.ariaLabel}
          className={KEY_CLASS}
        >
          {key.label}
        </button>
      ))}
      <button
        type="button"
        onMouseDown={preventFocusLoss}
        onClick={onBackspace}
        aria-label="Backspace"
        className={KEY_CLASS}
      >
        ⌫
      </button>
      {!isArithmeticOnly ? (
        <button
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={toggle}
          aria-expanded={open}
          className={
            open
              ? "inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 font-mono text-xs font-semibold text-[var(--accent-text)] transition-colors focus-visible:shadow-[var(--focus-ring)]"
              : "inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          }
        >
          Functions
        </button>
      ) : null}
      {open ? (
        <div role="group" aria-label="Function symbols" className="flex w-full flex-wrap items-center gap-1.5">
          {FUNCTION_KEYS.map((key) => (
            <button
              key={key.ariaLabel}
              type="button"
              onMouseDown={preventFocusLoss}
              onClick={() => insertKey(onInsert, key)}
              aria-label={key.ariaLabel}
              className={KEY_CLASS}
            >
              {key.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
