/**
 * Pure keyboard policy for a drill session.
 * Choice indexes are 0-based: the "1" key is `{ choice: 0 }`.
 */
export type SessionKeyAction =
  | "ignore"
  | "check"
  | "advance"
  | "hint"
  | "continueInterlude"
  | { choice: number };

export type SessionPhase = "learn" | "interlude" | "drill" | "complete";
export type SessionAnswerMode = "type" | "choice";

export interface SessionKeyTarget {
  tagName: string;
  /** Set for `<input>`. Compared case-insensitively. */
  inputType?: string;
  isContentEditable?: boolean;
  /** The event target is an `<a>` or `<button>`, or sits inside one. */
  insideLinkOrButton?: boolean;
  /** The event target sits inside `[data-workbench]`. */
  insideWorkbench?: boolean;
  /** The event target sits inside `[data-flag-note]`. */
  insideFlagNote?: boolean;
}

export interface SessionKeyInput {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  phase: SessionPhase;
  hasFeedback: boolean;
  answerMode: SessionAnswerMode;
  /** Choices currently on screen. Keys past this count are ignored. */
  choiceCount?: number;
  target?: SessionKeyTarget | null;
  /**
   * When false, Enter does not advance past feedback.
   * Omitted and `true` both stay armed.
   */
  advanceArmed?: boolean;
  /**
   * When false, H does not open a hint. Omitted stays enabled.
   */
  hintsEnabled?: boolean;
}

const NON_TEXT_INPUT_TYPES = new Set(["button", "submit", "checkbox", "radio"]);

export function isTextEntryTarget(target: SessionKeyTarget | null | undefined): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName.toLowerCase();
  if (tag === "textarea") return true;
  if (tag === "input") {
    const type = (target.inputType ?? "text").toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return false;
}

function isChoiceKey(key: string): boolean {
  return key === "1" || key === "2" || key === "3" || key === "4";
}

/** A click with `detail === 0` is keyboard activation, and only while the gesture is still open. */
export function isKeyboardActivation(detail: number, gestureOpen: boolean): boolean {
  return gestureOpen && detail === 0;
}

function isHintKey(key: string): boolean {
  return key === "h" || key === "H";
}

export function sessionKeyAction(input: SessionKeyInput): SessionKeyAction {
  if (input.metaKey || input.ctrlKey || input.altKey) return "ignore";
  if (input.repeat || input.isComposing) return "ignore";

  if (
    input.target?.insideFlagNote &&
    (input.key === "Enter" || isChoiceKey(input.key) || isHintKey(input.key))
  ) {
    return "ignore";
  }

  if (input.phase === "interlude") {
    if (isChoiceKey(input.key) || isHintKey(input.key)) return "ignore";
    if (input.key === "Enter") {
      if (input.target?.insideLinkOrButton || input.target?.insideWorkbench) return "ignore";
      return "continueInterlude";
    }
    return "ignore";
  }

  if (input.phase !== "drill") return "ignore";

  if (
    input.target?.insideWorkbench &&
    (input.key === "Enter" || isChoiceKey(input.key) || isHintKey(input.key))
  ) {
    return "ignore";
  }

  if (input.key === "Enter") {
    if (input.target?.insideLinkOrButton) return "ignore";
    if (!input.hasFeedback) {
      if (input.answerMode === "choice") return "ignore";
      return "check";
    }
    if (input.advanceArmed === false) return "ignore";
    return "advance";
  }

  if ((isChoiceKey(input.key) || isHintKey(input.key)) && isTextEntryTarget(input.target)) {
    return "ignore";
  }
  if ((isChoiceKey(input.key) || isHintKey(input.key)) && input.hasFeedback) {
    return "ignore";
  }

  if (isChoiceKey(input.key)) {
    if (input.advanceArmed === false) return "ignore";
    if (input.answerMode !== "choice") return "ignore";
    const index = Number(input.key) - 1;
    const count = input.choiceCount ?? 4;
    if (index < 0 || index >= count) return "ignore";
    return { choice: index };
  }

  if (isHintKey(input.key)) {
    if (input.hintsEnabled === false) return "ignore";
    return "hint";
  }
  return "ignore";
}
