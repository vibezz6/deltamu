import { useEffect, useCallback } from "react";

interface UseLessonKeyboardOptions {
  currentStep: number;
  totalSteps: number;
  sessionStarted: boolean;
  canAdvance: boolean;
  onAdvance: () => void;
  onPause?: () => void;
  onJumpToStep?: (step: number) => void;
  disabled?: boolean;
  /** When true, the hook will swallow 'f' to avoid clashing with global focus toggle while user is in deep work. */
  swallowFocusToggle?: boolean;
}

/**
 * Keyboard navigation for lesson steps.
 *
 * Shortcuts:
 * - Space / Enter   → trigger primary action (advance, check, reveal)
 * - ArrowDown / j   → focus next actionable element in current step
 * - ArrowUp / k     → focus previous actionable element
 * - Escape          → pause / exit session
 * - 1–7             → jump to unlocked step
 *
 * Ignored when typing in inputs, textareas, or contenteditable.
 */
export function useLessonKeyboard({
  currentStep,
  totalSteps,
  sessionStarted,
  canAdvance,
  onAdvance,
  onPause,
  onJumpToStep,
  disabled = false,
  swallowFocusToggle = false,
}: UseLessonKeyboardOptions) {
  const focusNextActionable = useCallback(() => {
    const active = document.activeElement;
    const actions = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-step-action]:not([disabled]):not([aria-disabled="true"])'
      )
    );
    if (!actions.length) return;

    const idx = active ? actions.indexOf(active as HTMLElement) : -1;
    const next = actions[idx + 1] ?? actions[0];
    next?.focus();
  }, []);

  const focusPrevActionable = useCallback(() => {
    const active = document.activeElement;
    const actions = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-step-action]:not([disabled]):not([aria-disabled="true"])'
      )
    );
    if (!actions.length) return;

    const idx = active ? actions.indexOf(active as HTMLElement) : -1;
    const prev = actions[idx - 1] ?? actions[actions.length - 1];
    prev?.focus();
  }, []);

  useEffect(() => {
    if (disabled) return;

    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        (e.target as HTMLElement)?.isContentEditable;
      const dialogOpen = document.querySelector(
        '[role="dialog"][aria-modal="true"]'
      );
      if (isTyping || dialogOpen) return;

      const key = e.key;

      // Space / Enter — primary action
      if (key === " " || key === "Enter") {
        e.preventDefault();
        if (!sessionStarted) {
          onAdvance();
          return;
        }
        if (canAdvance) {
          onAdvance();
          return;
        }
        // If can't advance, focus the next actionable element
        focusNextActionable();
        return;
      }

      // ArrowDown / j — next actionable
      if (key === "ArrowDown" || key === "j") {
        e.preventDefault();
        focusNextActionable();
        return;
      }

      // ArrowUp / k — previous actionable
      if (key === "ArrowUp" || key === "k") {
        e.preventDefault();
        focusPrevActionable();
        return;
      }

      // Escape — pause / exit
      if (key === "Escape") {
        e.preventDefault();
        onPause?.();
        return;
      }

      // Swallow 'f' in simple lesson to avoid global focus toggle conflict
      if ((key === "f" || key === "F") && swallowFocusToggle) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }

      // 1–7 — jump to step if unlocked
      const stepNum = parseInt(key, 10);
      if (
        !isNaN(stepNum) &&
        stepNum >= 1 &&
        stepNum <= totalSteps &&
        onJumpToStep
      ) {
        e.preventDefault();
        onJumpToStep(stepNum);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    disabled,
    currentStep,
    totalSteps,
    sessionStarted,
    canAdvance,
    onAdvance,
    onPause,
    onJumpToStep,
    focusNextActionable,
    focusPrevActionable,
    swallowFocusToggle,
  ]);
}
