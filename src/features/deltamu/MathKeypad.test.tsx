// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MathKeypad } from "./MathKeypad";

afterEach(cleanup);

function renderKeypad(tier?: number) {
  const inserted: Array<{ token: string; cursorOffset?: number }> = [];
  let backspaces = 0;
  const view = render(
    <MathKeypad
      tier={tier}
      onInsert={(token, cursorOffset) => inserted.push({ token, cursorOffset })}
      onBackspace={() => {
        backspaces += 1;
      }}
    />,
  );
  return {
    inserted,
    backspaces: () => backspaces,
    ...view,
  };
}

describe("MathKeypad", () => {
  it("inserts templates with an interior caret and keeps the exponent key plain", () => {
    const { inserted } = renderKeypad();
    fireEvent.click(screen.getByRole("button", { name: "Insert parentheses" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert closing parenthesis" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert square root" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert exponent" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert variable x" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert pi" }));

    expect(inserted).toEqual([
      { token: "()", cursorOffset: 1 },
      { token: ")" },
      { token: "√()", cursorOffset: 2 },
      { token: "^" },
      { token: "x" },
      { token: "π" },
    ]);
  });

  it("keeps mousedown from blurring the answer and adds backspace", () => {
    const { backspaces } = renderKeypad();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(16);
    for (const button of buttons) {
      expect(button.getAttribute("type")).toBe("button");
      expect(fireEvent.mouseDown(button)).toBe(false);
    }
    fireEvent.click(screen.getByRole("button", { name: "Backspace" }));
    expect(backspaces()).toBe(1);
  });

  it("starts collapsed below tier 7 and keeps a manual toggle across rerenders", () => {
    const { rerender } = renderKeypad(1);
    const toggle = screen.getByRole("button", { name: "Functions" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Insert sine" })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("group", { name: "Function symbols" })).toBeTruthy();

    rerender(
      <MathKeypad
        tier={3}
        onInsert={() => undefined}
        onBackspace={() => undefined}
      />,
    );
    expect(screen.getByRole("button", { name: "Functions" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Insert sine" })).toBeTruthy();
  });

  it("starts expanded at tier 7 and inserts function templates at the interior caret", () => {
    const { inserted } = renderKeypad(7);
    const toggle = screen.getByRole("button", { name: "Functions" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Insert sine" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert cosine" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert tangent" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert natural log" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert logarithm" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert exponential" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert parenthesized exponent" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert absolute value" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert infinity" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert imaginary unit" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert comma" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert plus-minus" }));

    expect(inserted).toEqual([
      { token: "sin()", cursorOffset: 4 },
      { token: "cos()", cursorOffset: 4 },
      { token: "tan()", cursorOffset: 4 },
      { token: "ln()", cursorOffset: 3 },
      { token: "log()", cursorOffset: 4 },
      { token: "e^()", cursorOffset: 3 },
      { token: "^()", cursorOffset: 2 },
      { token: "||", cursorOffset: 1 },
      { token: "∞" },
      { token: "i" },
      { token: "," },
      { token: "±" },
    ]);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Insert sine" })).toBeNull();
  });
});
