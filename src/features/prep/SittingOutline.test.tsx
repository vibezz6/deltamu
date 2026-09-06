// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SittingOutline } from "./SittingOutline";
import { getOutline } from "./outline";
import { PREP_SITTING_01_SLUG } from "@/features/stem/prep";

afterEach(cleanup);

describe("SittingOutline", () => {
  it("renders Goal, Why, and 3 beats as orientation with proceed to Idea", () => {
    const outline = getOutline(PREP_SITTING_01_SLUG)!;
    render(<SittingOutline outline={outline} />);
    expect(screen.getByTestId("outline")).toBeTruthy();
    expect(screen.getByRole("heading", { name: outline.title })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^goal$/i })).toBeTruthy();
    expect(screen.getByText(outline.goal)).toBeTruthy();
    expect(screen.getByText(outline.why)).toBeTruthy();
    for (const beat of outline.beats) {
      expect(screen.getByText(beat.title)).toBeTruthy();
      expect(screen.getByText(beat.takeaway)).toBeTruthy();
    }
    const proceed = screen.getByTestId("outline-proceed");
    expect(proceed.getAttribute("href")).toBe("#desk");
    expect(proceed.textContent).toMatch(/open the idea/i);
  });

  it("exposes no Check answers or Try solutions in the DOM", () => {
    const outline = getOutline(PREP_SITTING_01_SLUG)!;
    const { container } = render(<SittingOutline outline={outline} />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/6,000/);
    expect(container.querySelector("[data-testid='desk-progress']")).toBeNull();
  });
});
