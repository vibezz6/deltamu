import { describe, expect, it } from "vitest";
import { isKeyboardActivation, sessionKeyAction, type SessionKeyInput } from "./sessionKeys";

function key(overrides: Partial<SessionKeyInput> & Pick<SessionKeyInput, "key">): SessionKeyInput {
  return {
    phase: "drill",
    hasFeedback: false,
    answerMode: "choice",
    choiceCount: 4,
    ...overrides,
  };
}

describe("sessionKeyAction", () => {
  it("ignores modified, repeated, composing, and non-drill keys", () => {
    for (const extra of [
      { metaKey: true },
      { ctrlKey: true },
      { altKey: true },
      { repeat: true },
      { isComposing: true },
    ]) {
      expect(sessionKeyAction(key({ key: "1", ...extra }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "h", ...extra }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "Enter", ...extra }))).toBe("ignore");
    }
    expect(sessionKeyAction(key({ key: "Enter", phase: "learn" }))).toBe("ignore");
    expect(
      sessionKeyAction({
        key: "Enter",
        phase: "learn",
        hasFeedback: false,
        answerMode: "type",
      }),
    ).toBe("ignore");
    expect(sessionKeyAction(key({ key: "h", phase: "complete" }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "1", phase: "learn" }))).toBe("ignore");
  });

  it("lets 1–4 and H fall through while a text field is focused", () => {
    const textTargets = [
      { tagName: "input", inputType: "text" },
      { tagName: "INPUT" },
      { tagName: "input", inputType: "search" },
      { tagName: "textarea" },
      { tagName: "div", isContentEditable: true },
    ];
    for (const target of textTargets) {
      expect(sessionKeyAction(key({ key: "1", target }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "4", target }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "h", target }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "H", target }))).toBe("ignore");
    }
  });

  it("still honors 1–4 and H on non-text inputs", () => {
    for (const inputType of ["button", "submit", "checkbox", "radio"]) {
      const target = { tagName: "input", inputType };
      expect(sessionKeyAction(key({ key: "1", target }))).toEqual({ choice: 0 });
      expect(sessionKeyAction(key({ key: "H", target }))).toBe("hint");
    }
  });

  it("picks a 0-based choice only in choice mode, and hints outside feedback", () => {
    expect(sessionKeyAction(key({ key: "1" }))).toEqual({ choice: 0 });
    expect(sessionKeyAction(key({ key: "2" }))).toEqual({ choice: 1 });
    expect(sessionKeyAction(key({ key: "3" }))).toEqual({ choice: 2 });
    expect(sessionKeyAction(key({ key: "4" }))).toEqual({ choice: 3 });
    expect(sessionKeyAction(key({ key: "4", choiceCount: 3 }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "1", answerMode: "type" }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "1", hasFeedback: true }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "h" }))).toBe("hint");
    expect(sessionKeyAction(key({ key: "H" }))).toBe("hint");
    expect(sessionKeyAction(key({ key: "h", hasFeedback: true }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "h", answerMode: "type", target: null }))).toBe("hint");
  });

  it("checks or advances on Enter, and ignores Enter inside a link or button", () => {
    expect(sessionKeyAction(key({ key: "Enter", answerMode: "type" }))).toBe("check");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          answerMode: "type",
          target: { tagName: "input", inputType: "text" },
        }),
      ),
    ).toBe("check");
    expect(sessionKeyAction(key({ key: "Enter", hasFeedback: true }))).toBe("advance");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          hasFeedback: true,
          target: { tagName: "button", insideLinkOrButton: true },
        }),
      ),
    ).toBe("ignore");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          target: { tagName: "span", insideLinkOrButton: true },
        }),
      ),
    ).toBe("ignore");
    expect(sessionKeyAction(key({ key: "x" }))).toBe("ignore");
  });

  it("ignores H, 1–4, and Enter while focus is inside the workbench", () => {
    const target = { tagName: "canvas", insideWorkbench: true };
    for (const keyName of ["h", "H", "1", "2", "3", "4", "Enter"]) {
      expect(sessionKeyAction(key({ key: keyName, target }))).toBe("ignore");
      expect(
        sessionKeyAction(key({ key: keyName, target, hasFeedback: true })),
      ).toBe("ignore");
    }
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          hasFeedback: true,
          answerMode: "type",
          target: { tagName: "canvas", insideWorkbench: true },
        }),
      ),
    ).toBe("ignore");
    expect(
      sessionKeyAction(key({ key: "1", target: { tagName: "button", insideWorkbench: false } })),
    ).toEqual({ choice: 0 });
    expect(sessionKeyAction(key({ key: "h", target: { tagName: "div" } }))).toBe("hint");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          answerMode: "type",
          target: { tagName: "canvas", insideWorkbench: false },
        }),
      ),
    ).toBe("check");
  });

  it("continues an interlude on bare Enter and ignores H and 1–4", () => {
    expect(sessionKeyAction(key({ key: "Enter", phase: "interlude" }))).toBe("continueInterlude");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          phase: "interlude",
          answerMode: "type",
          target: { tagName: "input", inputType: "text" },
        }),
      ),
    ).toBe("continueInterlude");
    expect(sessionKeyAction(key({ key: "h", phase: "interlude" }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "H", phase: "interlude" }))).toBe("ignore");
    for (const keyName of ["1", "2", "3", "4"]) {
      expect(sessionKeyAction(key({ key: keyName, phase: "interlude" }))).toBe("ignore");
    }
    expect(sessionKeyAction(key({ key: "x", phase: "interlude" }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "Enter", phase: "interlude", metaKey: true }))).toBe(
      "ignore",
    );
    expect(sessionKeyAction(key({ key: "Enter", phase: "interlude", repeat: true }))).toBe(
      "ignore",
    );
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          phase: "interlude",
          target: { tagName: "button", insideLinkOrButton: true },
        }),
      ),
    ).toBe("ignore");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          phase: "interlude",
          target: { tagName: "a", insideLinkOrButton: true },
        }),
      ),
    ).toBe("ignore");
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          phase: "interlude",
          target: { tagName: "canvas", insideWorkbench: true },
        }),
      ),
    ).toBe("ignore");
    expect(
      sessionKeyAction(
        key({
          key: "h",
          phase: "interlude",
          target: { tagName: "canvas", insideWorkbench: true },
        }),
      ),
    ).toBe("ignore");
  });

  it("ignores H, 1–4, and Enter from a step field inside the workbench", () => {
    const target = { tagName: "input", inputType: "text", insideWorkbench: true };
    expect(sessionKeyAction(key({ key: "h", target }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "H", target }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "1", answerMode: "choice", target }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "4", answerMode: "choice", target }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "Enter", answerMode: "type", target }))).toBe("ignore");
    expect(
      sessionKeyAction(key({ key: "Enter", answerMode: "type", hasFeedback: true, target })),
    ).toBe("ignore");
  });

  it("holds Enter advance while a submit gesture is open", () => {
    expect(
      sessionKeyAction(key({ key: "Enter", hasFeedback: true, advanceArmed: false })),
    ).toBe("ignore");
    expect(sessionKeyAction(key({ key: "Enter", hasFeedback: true }))).toBe("advance");
    expect(
      sessionKeyAction(key({ key: "Enter", hasFeedback: true, advanceArmed: true })),
    ).toBe("advance");
    expect(
      sessionKeyAction(key({ key: "Enter", answerMode: "type", advanceArmed: false })),
    ).toBe("check");
  });

  it("ignores Enter, 1, and h inside a flag note before and after feedback", () => {
    const target = { tagName: "input", inputType: "text", insideFlagNote: true };
    for (const hasFeedback of [false, true]) {
      expect(
        sessionKeyAction(key({ key: "Enter", answerMode: "type", hasFeedback, target })),
      ).toBe("ignore");
      expect(sessionKeyAction(key({ key: "1", hasFeedback, target }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "h", hasFeedback, target }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "H", hasFeedback, target }))).toBe("ignore");
      expect(sessionKeyAction(key({ key: "4", hasFeedback, target }))).toBe("ignore");
    }
    expect(
      sessionKeyAction(
        key({
          key: "Enter",
          answerMode: "type",
          target: { tagName: "input", inputType: "text", insideFlagNote: false },
        }),
      ),
    ).toBe("check");
  });

  it("ignores hints when disabled, ignores choice-mode Enter, and holds 1–4 while unarmed", () => {
    expect(sessionKeyAction(key({ key: "h", hintsEnabled: false }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "H", hintsEnabled: false }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "1", hintsEnabled: false }))).toEqual({ choice: 0 });
    expect(sessionKeyAction(key({ key: "4", hintsEnabled: false }))).toEqual({ choice: 3 });
    expect(sessionKeyAction(key({ key: "h", hintsEnabled: true }))).toBe("hint");
    expect(sessionKeyAction(key({ key: "H" }))).toBe("hint");

    expect(
      sessionKeyAction(key({ key: "Enter", answerMode: "choice", hasFeedback: false })),
    ).toBe("ignore");
    expect(
      sessionKeyAction(key({ key: "Enter", answerMode: "type", hasFeedback: false })),
    ).toBe("check");
    expect(
      sessionKeyAction(key({ key: "Enter", answerMode: "choice", hasFeedback: true })),
    ).toBe("advance");

    expect(sessionKeyAction(key({ key: "1", advanceArmed: false }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "2", advanceArmed: false }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "3", advanceArmed: false }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "4", advanceArmed: false }))).toBe("ignore");
    expect(sessionKeyAction(key({ key: "2", advanceArmed: true }))).toEqual({ choice: 1 });
    expect(sessionKeyAction(key({ key: "3" }))).toEqual({ choice: 2 });
  });

  it("treats detail 0 as keyboard activation only while the gesture is open", () => {
    expect(isKeyboardActivation(0, true)).toBe(true);
    expect(isKeyboardActivation(1, true)).toBe(false);
    expect(isKeyboardActivation(0, false)).toBe(false);
  });
});
