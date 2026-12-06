// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MathKeypad } from "./MathKeypad";

afterEach(cleanup);

describe("MathKeypad", () => {
  it("inserts exponents, roots, pi, and parentheses from real buttons", () => {
    const inserted: string[] = [];
    render(<MathKeypad onInsert={(token) => inserted.push(token)} />);

    expect(screen.getByRole("group", { name: "Math symbols" })).toBeTruthy();

    for (const name of [
      "Insert variable x",
      "Insert exponent",
      "Insert square root",
      "Insert pi",
      "Insert opening parenthesis",
      "Insert closing parenthesis",
    ]) {
      fireEvent.click(screen.getByRole("button", { name }));
    }

    expect(inserted).toEqual(["x", "^", "√", "π", "(", ")"]);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(14);
    for (const button of buttons) {
      expect(button.getAttribute("type")).toBe("button");
    }
  });
});
