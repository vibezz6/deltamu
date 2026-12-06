"use client";

import { flushSync } from "react-dom";

export interface FieldEdit {
  value: string;
  cursor: number;
}

function clampIndex(value: string, index: number | null | undefined): number {
  if (index == null || !Number.isFinite(index)) return value.length;
  return Math.max(0, Math.min(value.length, Math.trunc(index)));
}

function clampRange(
  value: string,
  start: number | null | undefined,
  end: number | null | undefined,
): [number, number] {
  const a = clampIndex(value, start);
  const b = clampIndex(value, end);
  return a <= b ? [a, b] : [b, a];
}

/**
 * Insert `token` over the selection. An interior `cursorOffset` drops the caret
 * inside the token, or just after a wrapped selection.
 */
export function insertIntoField(
  value: string,
  start: number | null,
  end: number | null,
  token: string,
  cursorOffset?: number,
): FieldEdit {
  const [lo, hi] = clampRange(value, start, end);
  const interior =
    cursorOffset !== undefined && cursorOffset > 0 && cursorOffset < token.length;
  if (interior) {
    if (lo === hi) {
      return {
        value: value.slice(0, lo) + token + value.slice(hi),
        cursor: lo + cursorOffset,
      };
    }
    const selected = value.slice(lo, hi);
    const wrapped = token.slice(0, cursorOffset) + selected + token.slice(cursorOffset);
    return {
      value: value.slice(0, lo) + wrapped + value.slice(hi),
      cursor: lo + cursorOffset + (hi - lo),
    };
  }
  return {
    value: value.slice(0, lo) + token + value.slice(hi),
    cursor: lo + token.length,
  };
}

/** Delete the selection, or one character before the caret. A caret at 0 is a no-op. */
export function deleteBeforeCursor(
  value: string,
  start: number | null,
  end: number | null,
): FieldEdit {
  const [lo, hi] = clampRange(value, start, end);
  if (lo < hi) return { value: value.slice(0, lo) + value.slice(hi), cursor: lo };
  if (lo === 0) return { value, cursor: 0 };
  return { value: value.slice(0, lo - 1) + value.slice(lo), cursor: lo - 1 };
}

function placeCursor(el: HTMLInputElement, value: string, cursor: number) {
  el.focus();
  const pos = Math.max(0, Math.min(value.length, cursor));
  try {
    el.setSelectionRange(pos, pos);
  } catch {
    // Number inputs and detached nodes cannot host a caret.
  }
}

/**
 * Apply a pure field edit and restore focus plus the caret.
 * A missing input appends or deletes at the end of the current string.
 */
export function applyInputFieldEdit(
  el: HTMLInputElement | null,
  currentValue: string,
  setValue: (value: string) => void,
  mutator: (value: string, start: number | null, end: number | null) => FieldEdit,
): void {
  const start = el ? el.selectionStart : null;
  const end = el ? el.selectionEnd : null;
  const edit = mutator(currentValue, start, end);
  if (!el) {
    setValue(edit.value);
    return;
  }
  flushSync(() => setValue(edit.value));
  placeCursor(el, edit.value, edit.cursor);
  requestAnimationFrame(() => {
    if (!el.isConnected) return;
    placeCursor(el, edit.value, edit.cursor);
  });
}
