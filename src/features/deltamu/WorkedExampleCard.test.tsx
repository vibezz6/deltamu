// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { WorkedExample } from "./types";
import { WorkedExampleCard } from "./WorkedExampleCard";

const example: WorkedExample = {
  title: "Add across places",
  prompt: "Compute $20 + 22$.",
  steps: ["Line the places up.", "Add the ones.", "Add the tens."],
  answer: "42",
};

function renderCard(overrides: Partial<WorkedExample> = {}, kicker = "Example 1 · Add across places") {
  return render(<WorkedExampleCard example={{ ...example, ...overrides }} kicker={kicker} />);
}

afterEach(() => {
  cleanup();
});

describe("WorkedExampleCard", () => {
  it("starts with every step and the answer, then reveals one step at a time", () => {
    renderCard();

    expect(screen.getByText("Example 1 · Add across places")).toBeTruthy();
    expect(screen.getByText(/Compute/)).toBeTruthy();
    expect(screen.getByText("Line the places up.")).toBeTruthy();
    expect(screen.getByText("Add the ones.")).toBeTruthy();
    expect(screen.getByText("Add the tens.")).toBeTruthy();
    expect(screen.getByText(/Answer:/).textContent).toContain("42");
    expect(screen.queryByRole("img")).toBeNull();

    const list = screen.getByRole("list");
    expect(list.getAttribute("aria-live")).toBeNull();
    expect(list.getAttribute("aria-label")).toBeNull();
    for (const item of list.querySelectorAll("li")) {
      expect(item.className).toContain("min-w-0");
      expect(item.className).toContain("max-w-full");
      expect(item.className).toContain("overflow-x-auto");
    }
    const answer = screen.getByText(/Answer:/);
    expect(answer.className).toContain("min-w-0");
    expect(answer.className).toContain("max-w-full");
    expect(answer.className).toContain("overflow-x-auto");

    const stepThrough = screen.getByRole("button", { name: "Step through" });
    expect(stepThrough.getAttribute("type")).toBe("button");
    expect(stepThrough.getAttribute("aria-pressed")).toBe("false");
    expect(stepThrough.hasAttribute("autofocus")).toBe(false);
    expect(screen.queryByRole("button", { name: "Reveal next step" })).toBeNull();

    fireEvent.click(stepThrough);
    expect(screen.getByText("Line the places up.")).toBeTruthy();
    expect(screen.queryByText("Add the ones.")).toBeNull();
    expect(screen.queryByText("Add the tens.")).toBeNull();
    expect(screen.queryByText(/Answer:/)).toBeNull();
    expect(screen.getByRole("list").getAttribute("aria-live")).toBe("polite");
    expect(screen.getByRole("list").getAttribute("aria-label")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reveal answer" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reveal next step" }));
    expect(screen.getByText("Add the ones.")).toBeTruthy();
    expect(screen.queryByText("Add the tens.")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reveal next step" }));
    expect(screen.getByText("Add the tens.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reveal next step" })).toBeNull();
    expect(screen.queryByText(/Answer:/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    expect(screen.getByText(/Answer:/).textContent).toContain("42");
    expect(screen.queryByRole("button", { name: "Reveal answer" })).toBeNull();
    const answerLine = screen.getByText(/Answer:/);
    expect(answerLine.className).toContain("overflow-x-auto");

    const showAll = screen.getByRole("button", { name: "Show all steps" });
    expect(showAll.getAttribute("type")).toBe("button");
    expect(showAll.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(showAll);

    expect(screen.getByText("Add the ones.")).toBeTruthy();
    expect(screen.getByText("Add the tens.")).toBeTruthy();
    expect(screen.getByText(/Answer:/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Step through" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByRole("button", { name: "Reveal next step" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show all steps" })).toBeNull();
  });

  it("can return to the full example from the first revealed step", () => {
    renderCard(undefined, "Write in expanded form");
    expect(screen.getByText("Write in expanded form")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Step through" }));
    expect(screen.queryByText("Add the tens.")).toBeNull();
    const showAll = screen.getByRole("button", { name: "Show all steps" });
    expect(showAll.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(showAll);

    expect(screen.getByText("Line the places up.")).toBeTruthy();
    expect(screen.getByText("Add the ones.")).toBeTruthy();
    expect(screen.getByText("Add the tens.")).toBeTruthy();
    expect(screen.getByText(/Answer:/)).toBeTruthy();
    expect(screen.getByRole("list").getAttribute("aria-live")).toBeNull();
  });

  it("restarts at the first step after showing every step again", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Step through" }));
    fireEvent.click(screen.getByRole("button", { name: "Reveal next step" }));
    fireEvent.click(screen.getByRole("button", { name: "Show all steps" }));
    fireEvent.click(screen.getByRole("button", { name: "Step through" }));

    expect(screen.getByText("Line the places up.")).toBeTruthy();
    expect(screen.queryByText("Add the ones.")).toBeNull();
    expect(screen.getByRole("button", { name: "Reveal next step" })).toBeTruthy();
  });

  it("renders the example diagram when one is attached", () => {
    renderCard({
      diagram: { kind: "number-line", min: -2, max: 2, zero: true },
    });
    expect(screen.getByRole("img", { name: /number line from -2 to 2/i })).toBeTruthy();
  });
});
