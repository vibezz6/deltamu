// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewDrill } from "./ReviewDrill";
import type { ReviewDrillItem } from "./drillModel";

vi.mock("./actions", () => ({
  recordReviewVerdict: vi.fn(async () => ({ ok: true })),
}));

import { recordReviewVerdict } from "./actions";

afterEach(cleanup);

const items: ReviewDrillItem[] = [
  {
    reviewItemId: "r1",
    problemId: "p1",
    lessonTitle: "Integers & Absolute Value",
    prompt: "| -9 | equals?",
    answerText: "9",
    explanation: "Distance from zero.",
    streak: 0,
  },
];

describe("ReviewDrill", () => {
  it("shows the stem first and hides the answer until asked", () => {
    render(<ReviewDrill items={items} />);
    expect(screen.getByTestId("desk-stem").textContent).toContain("| -9 | equals?");
    expect(screen.queryByText("Distance from zero.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /show solution/i }));
    expect(screen.getByText("Distance from zero.")).toBeTruthy();
  });

  it("records a verdict and leaves the item", async () => {
    render(<ReviewDrill items={items} />);
    fireEvent.click(screen.getByRole("button", { name: /show solution/i }));
    fireEvent.click(screen.getByRole("button", { name: /got it now/i }));
    await waitFor(() => {
      expect(recordReviewVerdict).toHaveBeenCalledWith("r1", true);
    });
  });
});
