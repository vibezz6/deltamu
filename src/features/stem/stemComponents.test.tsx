// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { ConfidencePicker } from "@/features/stem/ConfidencePicker";
import { PitfallsCallout } from "@/features/stem/PitfallsCallout";

afterEach(cleanup);

describe("ConfidencePicker", () => {
  it("renders three options and reports the pick", () => {
    const onPick = vi.fn();
    render(<ConfidencePicker value={null} onPick={onPick} />);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    fireEvent.click(screen.getByRole("radio", { name: /i think so/i }));
    expect(onPick).toHaveBeenCalledWith("think");
  });

  it("marks the chosen option", () => {
    render(<ConfidencePicker value="sure" onPick={vi.fn()} />);
    expect(screen.getByRole("radio", { name: /i'm sure/i }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("PitfallsCallout", () => {
  it("lists the common traps", () => {
    render(<PitfallsCallout pitfalls={["Trap one", "Trap two"]} mistakes={[]} commonMistakeType={{ type: "calculation", count: 0 }} />);
    expect(screen.getByText(/common traps/i)).toBeTruthy();
    expect(screen.getByText("Trap one")).toBeTruthy();
    expect(screen.getByText("Trap two")).toBeTruthy();
  });

  it("surfaces session weak-spots + the dominant pattern when present", () => {
    render(<PitfallsCallout pitfalls={["p"]} mistakes={["sign error"]} commonMistakeType={{ type: "attention", count: 3 }} />);
    expect(screen.getByText(/sign error/)).toBeTruthy();
    expect(screen.getByText(/mostly attention/i)).toBeTruthy();
  });
});
