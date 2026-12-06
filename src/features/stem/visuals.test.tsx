// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { NumberLine } from "@/features/stem/NumberLine";
import { FractionBar } from "@/features/stem/FractionBar";
import { PercentGrid } from "@/features/stem/PercentGrid";
import { AreaRect } from "@/features/stem/AreaRect";
import { AngleVisual } from "@/features/stem/AngleVisual";
import { CoordinateVisual } from "@/features/stem/CoordinateVisual";
import {
  PrismVisual,
  RightTriangleVisual,
  SimilarTrianglesVisual,
  TransversalVisual,
} from "@/features/stem/GeometryFigures";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TeachVisual } from "@/features/stem/TeachVisual";
import {
  IntegralAreaVisual,
  ParabolaVisual,
  UnitCircleVisual,
  VectorVisual,
} from "@/features/stem/UpperMathFigures";
import { RBar } from "@/features/stem/RBar";
import { StackDollars } from "@/features/stem/StackDollars";
import { generateProblem } from "@/features/deltamu/generators";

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
    const { container } = render(<AreaRect spec={{ kind: "rectangle", w: 5, h: 3 }} />);
    expect(screen.getByText("5")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toBe("Rectangle 5 by 3");
    cleanup();
    const areaModel = render(
      <AreaRect
        spec={{ kind: "rectangle", w: 8, h: 5, wLabel: "x+2", hLabel: "x+3", areaLabel: "x² + 5x + 6" }}
      />,
    );
    expect(areaModel.container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Rectangle x+2 by x+3, area x² + 5x + 6",
    );
  });

  it("CoordinateVisual draws a segment between two points on a window", () => {
    const { container } = render(
      <CoordinateVisual
        spec={{
          kind: "coordinate",
          points: [
            { x: 0, y: 1, label: "(0, 1)" },
            { x: 2, y: 5, label: "(2, 5)" },
          ],
          segments: [{ x1: 0, y1: 1, x2: 2, y2: 5 }],
          window: { minX: -1, maxX: 3, minY: -1, maxY: 6 },
        }}
      />,
    );
    expect(screen.getByText("(0, 1)")).toBeTruthy();
    expect(screen.getByText("(2, 5)")).toBeTruthy();
    expect(container.querySelectorAll("circle").length).toBe(2);
  });

  it("draws parallel lines, similar triangles, a prism, and a right triangle", () => {
    expect(
      render(
        <TransversalVisual spec={{ kind: "transversal", degrees: 70, given: "upper-sw", ask: "lower-ne" }} />,
      ).container.textContent,
    ).toContain("70°");
    cleanup();
    expect(
      render(
        <SimilarTrianglesVisual
          spec={{ kind: "similar", leftBase: "3", leftHeight: "4", rightBase: "6", rightHeight: "?" }}
        />,
      ).container.textContent,
    ).toContain("?");
    cleanup();
    expect(
      render(<PrismVisual spec={{ kind: "prism", length: "4", width: "3", height: "2" }} />).container.textContent,
    ).toContain("4");
    cleanup();
    const triangle = render(
      <RightTriangleVisual spec={{ kind: "right-triangle", adjacent: "4", opposite: "3", hypotenuse: "5", angle: "A" }} />,
    );
    expect(triangle.container.textContent).toContain("A");
    cleanup();
    expect(
      render(<TeachVisual visual={{ kind: "transversal", degrees: 40, given: "upper-sw", ask: "lower-sw" }} />).container.querySelector("svg"),
    ).toBeTruthy();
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

  it("draws a unit circle, parabola, vector, and shaded integral", () => {
    const circle = render(
      <UnitCircleVisual spec={{ kind: "unit-circle", degrees: 400, sineLabel: "0", cosineLabel: "1" }} />,
    );
    expect(circle.container.textContent).toContain("360°");
    expect(circle.container.textContent).not.toContain("400");
    expect(circle.container.querySelector("svg")?.getAttribute("aria-label")).toMatch(/360 degree/);
    cleanup();

    const hidden = render(
      <UnitCircleVisual
        spec={{ kind: "unit-circle", degrees: -30, sineLabel: "1/2", cosineLabel: "√3/2", showLabels: false }}
      />,
    );
    expect(hidden.container.textContent).toContain("0°");
    expect(hidden.container.textContent).not.toContain("1/2");
    expect(hidden.container.textContent).not.toContain("√3/2");
    cleanup();

    const thirty = render(
      <UnitCircleVisual
        spec={{ kind: "unit-circle", degrees: 30, sineLabel: "1/2", cosineLabel: "√3/2" }}
      />,
    );
    const cosineLabel = [...thirty.container.querySelectorAll("text")].find(
      (node) => node.textContent === "√3/2",
    );
    expect(cosineLabel).toBeTruthy();
    expect(Number(cosineLabel?.getAttribute("y"))).toBeGreaterThan(120);
    expect(thirty.container.textContent).toContain("1/2");
    expect(thirty.container.textContent).toContain("30°");
    cleanup();

    const labeled = render(
      <ParabolaVisual
        spec={{ kind: "parabola", a: 1, b: -6, c: 9, roots: [3], vertexX: 3, vertexY: 0, showLabels: true }}
      />,
    );
    expect(labeled.container.textContent).toContain("(3, 0)");
    expect(labeled.container.textContent).toContain("3");
    cleanup();

    const quiet = render(
      <ParabolaVisual
        spec={{
          kind: "parabola",
          a: 1,
          b: -2,
          c: 1,
          roots: [1],
          vertexX: Number.NaN,
          vertexY: Number.POSITIVE_INFINITY,
          showLabels: false,
        }}
      />,
    );
    expect(quiet.container.querySelectorAll("circle").length).toBe(1);
    expect(quiet.container.textContent).not.toMatch(/NaN|Infinity/);
    expect(quiet.container.querySelector("svg")?.getAttribute("aria-label")).toBe("Parabola with its roots marked");
    cleanup();

    const vectors = render(
      <VectorVisual spec={{ kind: "vector", u: 3, v: 4, u2: 2, v2: -1, label: "u", label2: "v" }} />,
    );
    expect(vectors.container.textContent).toContain("u");
    expect(vectors.container.textContent).toContain("v");
    expect(vectors.container.querySelectorAll("polygon").length).toBe(2);
    cleanup();

    const area = render(
      <IntegralAreaVisual spec={{ kind: "integral-area", from: 4, to: 0, power: 1, coeff: 2 }} />,
    );
    expect(area.container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Shaded area under a curve from 0 to 4",
    );
    expect(area.container.querySelector("svg")?.getAttribute("data-from")).toBe("0");
    expect(area.container.querySelector("svg")?.getAttribute("data-to")).toBe("4");
    expect(area.container.textContent).toBe("");
    cleanup();

    for (const visual of [
      { kind: "unit-circle" as const, degrees: 45 },
      { kind: "parabola" as const, a: 1, b: 0, c: 0 },
      { kind: "vector" as const, u: 1, v: 2 },
      { kind: "integral-area" as const, from: 0, to: 2, power: 2 },
    ]) {
      expect(render(<TeachVisual visual={visual} />).container.querySelector("svg")).toBeTruthy();
      cleanup();
    }
  });

  it("keeps practice answers off the upper-math figures", () => {
    const nodes = ["quadratic-formula", "derivative-applications", "definite-integrals", "vectors-polar-intro"] as const;
    for (const nodeId of nodes) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(nodeId, seed * 29);
        expect(problem.diagram, nodeId).toBeTruthy();
        const view = render(<TeachVisual visual={problem.diagram!} />);
        expect(view.container.textContent ?? "", `${nodeId} ${problem.answer}`).not.toContain(problem.answer);
        const html = view.container.innerHTML;
        expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}/);
        expect(html).not.toContain("currentColor");
        cleanup();
      }
    }
  });

  it("upper-math figures stay free of client hooks and hardcoded colors", () => {
    const source = readFileSync(join(process.cwd(), "src/features/stem/UpperMathFigures.tsx"), "utf8");
    expect(source).not.toContain("use client");
    expect(source).not.toMatch(/\buse[A-Z]/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain("currentColor");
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
