// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { StageRail } from "@/features/stem/StageRail";
import { ConfidencePicker } from "@/features/stem/ConfidencePicker";
import { PitfallsCallout } from "@/features/stem/PitfallsCallout";

afterEach(cleanup);

const RAIL = ["Learn", "Guided", "You-try", "Reps", "Prove it", "Lock in"];

describe("StageRail", () => {
  it("renders one button per stage + a 'Step N of M' header", () => {
    render(
      <StageRail
        labels={RAIL}
        currentStep={1}
        totalSteps={6}
        canAdvanceTo={() => true}
        onJump={vi.fn()}
        recentlyCompletedStep={null}
        disabledReason={() => undefined}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(6);
    expect(screen.getByText(/step 1 of 6/i)).toBeTruthy();
  });

  it("exposes lesson progress and step context to assistive tech", () => {
    render(
      <StageRail
        labels={RAIL}
        currentStep={1}
        totalSteps={6}
        canAdvanceTo={(s) => s <= 1}
        onJump={vi.fn()}
        recentlyCompletedStep={null}
        disabledReason={(s) => (s === 2 ? "Answer the quick check first" : "Complete the previous step first")}
      />,
    );

    expect(screen.getByRole("group", { name: /lesson progress/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /step 1 of 6: learn.*current/i })).toBeTruthy();

    const locked = screen.getByRole("button", {
      name: /step 2 of 6: guided.*locked: answer the quick check first/i,
    }) as HTMLButtonElement;
    expect(locked.disabled).toBe(true);
  });

  it("jumps to a reachable stage (node i → machine step i+1)", () => {
    const onJump = vi.fn();
    render(
      <StageRail
        labels={["A", "B", "C"]}
        currentStep={2}
        totalSteps={3}
        canAdvanceTo={() => true}
        onJump={onJump}
        recentlyCompletedStep={null}
        disabledReason={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /step 1 of 3: a/i }));
    expect(onJump).toHaveBeenCalledWith(1);
  });

  it("locks + disables an unreachable future stage", () => {
    const onJump = vi.fn();
    render(
      <StageRail
        labels={["A", "B", "C"]}
        currentStep={1}
        totalSteps={3}
        canAdvanceTo={(s) => s <= 1}
        onJump={onJump}
        recentlyCompletedStep={null}
        disabledReason={() => "not yet"}
      />,
    );
    const locked = screen.getByRole("button", { name: /step 3 of 3: c.*locked: not yet/i }) as HTMLButtonElement;
    expect(locked.disabled).toBe(true);
    fireEvent.click(locked);
    expect(onJump).not.toHaveBeenCalled();
  });
});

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
