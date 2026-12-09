"use client";

import { useState } from "react";

interface MathKeypadProps {
  onInsert: (token: string, cursorOffset?: number) => void;
  onBackspace: () => void;
  tier?: number;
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
  "inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 font-mono text-sm text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]";

const BASE_KEYS: readonly KeySpec[] = [
  { label: "+", token: " + ", ariaLabel: "Insert plus sign" },
  { label: "−", token: "-", ariaLabel: "Insert minus sign" },
  { label: "/", token: "/", ariaLabel: "Insert fraction slash" },
  { label: ".", token: ".", ariaLabel: "Insert decimal point" },
  { label: "(", token: "()", ariaLabel: "Insert parentheses", cursorOffset: 1 },
  { label: ")", token: ")", ariaLabel: "Insert closing parenthesis" },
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
 * Slim helper bar for fractions, exponents, roots, and upper-math functions.
 * Keys wrap instead of squeezing, so the bar stays tappable on a phone.
 * Tiers 7–10 open the function row; a manual toggle sticks across problems.
 */
export function MathKeypad({
  onInsert,
  onBackspace,
  tier,
  pinned: pinnedProp,
  onPinnedChange,
}: MathKeypadProps) {
  const [pinnedState, setPinnedState] = useState<boolean | null>(null);
  const controlled = pinnedProp !== undefined;
  const pinned = controlled ? pinnedProp : pinnedState;
  const open = pinned ?? (tier ?? 0) >= 7;

  const toggle = () => {
    const next = !open;
    if (onPinnedChange) onPinnedChange(next);
    if (!controlled) setPinnedState(next);
  };

  return (
    <div role="group" aria-label="Math symbols" className="flex max-w-full flex-wrap items-center gap-1.5">
      {BASE_KEYS.map((key) => (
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
      <button
        type="button"
        onMouseDown={preventFocusLoss}
        onClick={toggle}
        aria-expanded={open}
        className={
          open
            ? "inline-flex h-10 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] px-3 font-mono text-xs font-semibold text-[var(--ink)] transition-colors"
            : "inline-flex h-10 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        }
      >
        Functions
      </button>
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
