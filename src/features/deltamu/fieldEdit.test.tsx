/**
 * @vitest-environment jsdom
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  applyInputFieldEdit,
  deleteBeforeCursor,
  insertIntoField,
} from "./fieldEdit";

describe("insertIntoField", () => {
  it("appends a plain token when the caret is missing or at the end", () => {
    expect(insertIntoField("2", null, null, "x")).toEqual({ value: "2x", cursor: 2 });
    expect(insertIntoField("2x", 2, 2, "^")).toEqual({ value: "2x^", cursor: 3 });
  });

  it("clamps reversed and out-of-range selections before replacing them", () => {
    expect(insertIntoField("abcd", 3, 1, "+")).toEqual({ value: "a+d", cursor: 2 });
    expect(insertIntoField("ab", -4, 80, "x")).toEqual({ value: "x", cursor: 1 });
  });

  it("places the caret inside a template when nothing is selected", () => {
    expect(insertIntoField("x", 1, 1, "()", 1)).toEqual({ value: "x()", cursor: 2 });
    expect(insertIntoField("", 0, 0, "√()", 2)).toEqual({ value: "√()", cursor: 2 });
    expect(insertIntoField("sin", 3, 3, "()", 1)).toEqual({ value: "sin()", cursor: 4 });
  });

  it("wraps a selection and parks the caret after the wrapped text", () => {
    expect(insertIntoField("12", 0, 2, "√()", 2)).toEqual({ value: "√(12)", cursor: 4 });
    expect(insertIntoField("ab12cd", 2, 4, "()", 1)).toEqual({ value: "ab(12)cd", cursor: 5 });
    expect(insertIntoField("12", 2, 0, "||", 1)).toEqual({ value: "|12|", cursor: 3 });
  });

  it("keeps a plain replace when the offset is not strictly inside the token", () => {
    expect(insertIntoField("x", 1, 1, "()", 0)).toEqual({ value: "x()", cursor: 3 });
    expect(insertIntoField("x", 1, 1, "()", 2)).toEqual({ value: "x()", cursor: 3 });
    expect(insertIntoField("xy", 0, 5, "z")).toEqual({ value: "z", cursor: 1 });
  });
});

describe("deleteBeforeCursor", () => {
  it("deletes a selection, one character before the caret, or nothing at the start", () => {
    expect(deleteBeforeCursor("abcd", 1, 3)).toEqual({ value: "ad", cursor: 1 });
    expect(deleteBeforeCursor("abcd", 3, 1)).toEqual({ value: "ad", cursor: 1 });
    expect(deleteBeforeCursor("√(π)", 3, 3)).toEqual({ value: "√()", cursor: 2 });
    expect(deleteBeforeCursor("ab", 0, 0)).toEqual({ value: "ab", cursor: 0 });
    expect(deleteBeforeCursor("", null, null)).toEqual({ value: "", cursor: 0 });
  });
});

describe("applyInputFieldEdit", () => {
  it("appends when the input is not mounted", () => {
    const setValue = vi.fn();
    applyInputFieldEdit(null, "2", setValue, (value, start, end) =>
      insertIntoField(value, start, end, "x"),
    );
    expect(setValue).toHaveBeenCalledWith("2x");
  });

  it("deletes the last character when backspace has no mounted input", () => {
    const setValue = vi.fn();
    applyInputFieldEdit(null, "2x", setValue, deleteBeforeCursor);
    expect(setValue).toHaveBeenCalledWith("2");
  });

  it("restores the caret inside an inserted template", () => {
    function Harness() {
      const ref = useRef<HTMLInputElement>(null);
      const [value, setValue] = useState("");
      return (
        <>
          <input ref={ref} aria-label="field" value={value} onChange={(e) => setValue(e.target.value)} />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              applyInputFieldEdit(ref.current, value, setValue, (current, start, end) =>
                insertIntoField(current, start, end, "()", 1),
              )
            }
          >
            insert
          </button>
        </>
      );
    }

    render(<Harness />);
    const input = screen.getByRole("textbox", { name: "field" }) as HTMLInputElement;
    fireEvent.click(screen.getByRole("button", { name: "insert" }));
    expect(input.value).toBe("()");
    expect(input.selectionStart).toBe(1);
    expect(input.selectionEnd).toBe(1);
  });
});
