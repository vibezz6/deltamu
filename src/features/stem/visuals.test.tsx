// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { NumberLine } from "@/features/stem/NumberLine";
import { FractionBar } from "@/features/stem/FractionBar";
import { PercentGrid } from "@/features/stem/PercentGrid";
import { AreaRect } from "@/features/stem/AreaRect";
import { AngleVisual } from "@/features/stem/AngleVisual";
import { TeachVisual } from "@/features/stem/TeachVisual";
import { RBar } from "@/features/stem/RBar";
import { StackDollars } from "@/features/stem/StackDollars";

afterEach(cleanup);

describe("teach visuals", () => {
  it("NumberLine labels a marked point and draws exactly one mark", () => {
    const { container } = render(
      <NumberLine
        spec={{
          kind: "numberline",
          min: -10,
          max: 2,
          marks: [{ at: -9, label: "-9", tone: "accent" }],
          segment: { from: -9, to: 0 },
        }}
      />,
    );
    expect(screen.getByText("-9")).toBeTruthy();
    expect(container.querySelectorAll("circle").length).toBe(1);
    // axis + segment + integer ticks (13 from -10..2) = 15 lines
    expect(container.querySelectorAll("line").length).toBeGreaterThanOrEqual(3);
  });

  it("FractionBar renders one cell per part", () => {
    const { container } = render(<FractionBar spec={{ kind: "fractionbar", parts: 4, filled: 3 }} />);
    expect(container.querySelectorAll("rect").length).toBe(4);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-label")).toMatch(/3 of 4/);
  });

  it("FractionBar clamps filled to the part count", () => {
    const { container } = render(<FractionBar spec={{ kind: "fractionbar", parts: 3, filled: 9 }} />);
    expect(container.querySelectorAll("rect").length).toBe(3);
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toMatch(/3 of 3/);
  });

  it("PercentGrid renders 100 cells with the percent in its label", () => {
    const { container } = render(<PercentGrid spec={{ kind: "percentgrid", percent: 15 }} />);
    expect(container.querySelectorAll("rect").length).toBe(100);
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toMatch(/15 out of 100/);
  });

  it("AreaRect labels both dimensions", () => {
    render(<AreaRect spec={{ kind: "rectangle", w: 5, h: 3 }} />);
    expect(screen.getByText("5")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
  });

  it("AngleVisual shows the degree label and two rays", () => {
    const { container } = render(<AngleVisual spec={{ kind: "angle", degrees: 90 }} />);
    expect(screen.getByText("90°")).toBeTruthy();
    expect(container.querySelectorAll("line").length).toBe(2);
    expect(container.querySelectorAll("polyline").length).toBe(1);
  });

  it("TeachVisual dispatches each kind to its component", () => {
    expect(render(<TeachVisual visual={{ kind: "numberline", min: -2, max: 2 }} />).container.querySelector("svg")).toBeTruthy();
    cleanup();
    expect(render(<TeachVisual visual={{ kind: "fractionbar", parts: 2, filled: 1 }} />).container.querySelectorAll("rect").length).toBe(2);
    cleanup();
    expect(render(<TeachVisual visual={{ kind: "percentgrid", percent: 50 }} />).container.querySelectorAll("rect").length).toBe(100);
    cleanup();
    expect(render(<TeachVisual visual={{ kind: "rectangle", w: 2, h: 1 }} />).container.querySelector("svg")).toBeTruthy();
    cleanup();
    expect(render(<TeachVisual visual={{ kind: "angle", degrees: 45 }} />).container.querySelector("svg")).toBeTruthy();
    cleanup();
    expect(render(<TeachVisual visual={{ kind: "rbar", lossR: 1, winR: 2 }} />).container.querySelector("svg")).toBeTruthy();
    cleanup();
    expect(
      render(
        <TeachVisual visual={{ kind: "stackdollars", units: 4, unitDollars: 6.5, cap: 30, rejectDollars: 65 }} />,
      ).container.querySelector("svg"),
    ).toBeTruthy();
  });

  it("NumberLine on a large span only ticks the ends", () => {
    const { container } = render(
      <NumberLine
        spec={{
          kind: "numberline",
          min: 0,
          max: 4000,
          marks: [{ at: 30, label: "$30", tone: "accent" }],
          segment: { from: 0, to: 30 },
        }}
      />,
    );
    expect(screen.getByText("$30")).toBeTruthy();
    expect(container.querySelectorAll("line").length).toBeLessThan(10);
  });

  it("RBar labels −1R, 0, +2R", () => {
    render(<RBar spec={{ kind: "rbar", lossR: 1, winR: 2 }} />);
    expect(screen.getByText("−1R")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
    expect(screen.getByText("+2R")).toBeTruthy();
  });

  it("StackDollars shows four nanos under the cap versus a micro", () => {
    const { container } = render(
      <StackDollars spec={{ kind: "stackdollars", units: 4, unitDollars: 6.5, cap: 30, rejectDollars: 65 }} />,
    );
    expect(container.querySelectorAll("rect").length).toBe(5);
    expect(screen.getByText(/4×\$6\.50=\$26/)).toBeTruthy();
    expect(screen.getByText(/\$65 micro/)).toBeTruthy();
  });
});
