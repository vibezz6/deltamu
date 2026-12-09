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
import { getNode } from "@/features/deltamu/graph";
import { LessonDiagram } from "@/features/deltamu/LessonDiagram";
import {
  RightTriangleAdapter,
  SimilarTrianglesPair,
  TriangleFigure,
} from "@/features/stem/TriangleFigure";
import { CylinderFigure } from "@/features/stem/CylinderFigure";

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

  it("TriangleFigure draws angle sums, exterior angles, altitudes, and adapters", () => {
    const sum = render(
      <TriangleFigure spec={{ kind: "triangle", angles: { left: "45°", right: "65°", top: "?" } }} />,
    );
    const sumSvg = sum.container.querySelector("svg");
    expect(sumSvg?.getAttribute("role")).toBe("img");
    expect(sumSvg?.getAttribute("aria-label")).toBe("Triangle with labeled angles");
    expect(sum.container.textContent).toContain("45°");
    expect(sum.container.textContent).toContain("65°");
    expect(sum.container.textContent).toContain("?");
    expect(sum.container.textContent).not.toContain("70");
    expect(sum.container.querySelectorAll("polyline").length).toBe(3);
    const unknown = [...sum.container.querySelectorAll("text")].find((node) => node.textContent === "?");
    expect(unknown?.getAttribute("class")).toContain("fill-[var(--accent)]");
    expectTextInset(sumSvg, 14);
    cleanup();

    const exterior = render(
      <TriangleFigure
        spec={{ kind: "triangle", angles: { top: "35°", left: "70°" }, exteriorAngle: "?" }}
      />,
    );
    expect(exterior.container.textContent).toContain("35°");
    expect(exterior.container.textContent).toContain("70°");
    expect(exterior.container.textContent).toContain("?");
    expect(exterior.container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Triangle with exterior angle marked",
    );
    const ray = [...exterior.container.querySelectorAll("line")].some(
      (line) => Number(line.getAttribute("x2")) >= 220,
    );
    expect(ray).toBe(true);
    expectTextInset(exterior.container.querySelector("svg"), 14);
    cleanup();

    const altitude = render(
      <TriangleFigure spec={{ kind: "triangle", sides: { base: "10" }, altitude: "6" }} />,
    );
    expect(altitude.container.textContent).toContain("10");
    expect(altitude.container.textContent).toContain("6");
    expect(altitude.container.textContent).not.toContain("30");
    expect(altitude.container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Triangle with base 10 and height 6",
    );
    const dashed = [...altitude.container.querySelectorAll("line")].find(
      (line) => line.getAttribute("stroke-dasharray") === "4 3",
    );
    expect(dashed?.getAttribute("stroke")).toBe("var(--accent)");
    expectTextInset(altitude.container.querySelector("svg"), 14);
    cleanup();

    const right = render(
      <RightTriangleAdapter
        spec={{ kind: "right-triangle", adjacent: "6", opposite: "8", hypotenuse: "?" }}
      />,
    );
    expect(right.container.textContent).toContain("6");
    expect(right.container.textContent).toContain("8");
    expect(right.container.textContent).toContain("?");
    expect(right.container.querySelector("svg")?.getAttribute("aria-label")).toBe("Right triangle");
    expect(right.container.querySelector("polyline")?.getAttribute("stroke")).toBe("var(--accent)");
    expectTextInset(right.container.querySelector("svg"), 14);
    cleanup();

    const similar = render(
      <SimilarTrianglesPair
        spec={{ kind: "similar", leftBase: "3", leftHeight: "4", rightBase: "6", rightHeight: "?" }}
      />,
    );
    const similarSvg = similar.container.querySelector("svg");
    expect(similarSvg?.getAttribute("viewBox")).toBe("0 0 240 132");
    expect(similarSvg?.getAttribute("aria-label")).toBe("Two similar right triangles");
    expect(similar.container.querySelectorAll("polyline").length).toBe(2);
    const rightHeight = [...similar.container.querySelectorAll("text")].find((node) => node.textContent === "?");
    expect(Number(rightHeight?.getAttribute("x"))).toBeLessThanOrEqual(220);
    expect(rightHeight?.getAttribute("class")).toContain("fill-[var(--accent)]");
    expectTextInset(similarSvg, 16);
    cleanup();

    const source = readFileSync(join(process.cwd(), "src/features/stem/TriangleFigure.tsx"), "utf8");
    expect(source).not.toContain("use client");
    expect(source).not.toMatch(/\buse[A-Z]/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain("currentColor");

    const node = getNode("angles-triangles");
    expect(node?.diagram?.kind).toBe("triangle");
    const learn = render(<TeachVisual visual={node!.diagram!} />);
    expect(learn.container.querySelector("svg")?.getAttribute("role")).toBe("img");
    expect(learn.container.textContent).toContain("45°");
    expect(learn.container.textContent).toContain("65°");
    expect(learn.container.textContent).toContain("?");
    expect(learn.container.textContent).not.toContain("70");
    cleanup();

    const example = node?.workedExamples[0]?.diagram;
    expect(example?.kind).toBe("triangle");
    const worked = render(<LessonDiagram diagram={example!} />);
    expect(worked.container.querySelector("svg")?.getAttribute("role")).toBe("img");
    expect(worked.container.textContent).toContain("?");
    expect(worked.container.textContent).not.toContain("70");
  });

  it("CylinderFigure draws a labeled solid and hides the volume", () => {
    const drawn = render(
      <CylinderFigure spec={{ kind: "cylinder", radius: "3", height: "2" }} />,
    );
    const svg = drawn.container.querySelector("svg");
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe("Cylinder with radius 3 and height 2");
    expect(drawn.container.textContent).toContain("r = 3");
    expect(drawn.container.textContent).toContain("h = 2");
    expect(drawn.container.textContent).not.toContain("56.52");
    expect(drawn.container.textContent).not.toContain("Circle");
    expectTextInset(svg, 14);
    expect(svg?.getAttribute("style")?.replace(/\s+/g, "")).toContain("max-width:240px");
    expect(svg?.querySelectorAll("ellipse").length).toBeGreaterThan(0);
    const radius = [...(svg?.querySelectorAll("line") ?? [])].find(
      (line) =>
        line.getAttribute("stroke") === "var(--accent)" &&
        line.getAttribute("stroke-dasharray") === "4 3",
    );
    expect(radius).toBeTruthy();
    cleanup();

    const unknown = render(
      <CylinderFigure spec={{ kind: "cylinder", radius: "4", height: "?" }} />,
    );
    const mark = [...unknown.container.querySelectorAll("text")].find((node) => node.textContent === "?");
    expect(mark?.getAttribute("class")).toContain("fill-[var(--accent)]");
    expect(unknown.container.textContent).toContain("r = 4");
    expectTextInset(unknown.container.querySelector("svg"), 14);
    cleanup();

    const source = readFileSync(join(process.cwd(), "src/features/stem/CylinderFigure.tsx"), "utf8");
    expect(source).not.toContain("use client");
    expect(source).not.toMatch(/\buse[A-Z]/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain("currentColor");

    const node = getNode("surface-area-volume");
    expect(node?.diagram?.kind).toBe("prism");
    expect(node?.workedExamples[0]?.diagram?.kind).toBe("prism");
    expect(node?.workedExamples[1]?.diagram?.kind).toBe("cylinder");
    const example = node?.workedExamples[1]?.diagram;
    expect(example?.kind).toBe("cylinder");
    const taught = render(<TeachVisual visual={example!} />);
    expect(taught.container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Cylinder with radius 3 and height 2",
    );
    expect(taught.container.textContent).not.toContain("56.52");
    expect(taught.container.textContent).not.toContain("Circle");
    cleanup();

    const lesson = render(<LessonDiagram diagram={example!} />);
    expect(lesson.container.querySelector("svg")?.getAttribute("role")).toBe("img");
    expect(lesson.container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Cylinder with radius 3 and height 2",
    );
    expect(lesson.container.textContent).not.toContain("56.52");
    expect(lesson.container.textContent).not.toContain("Circle");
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

const FOUNDATIONAL_FIGURES = [
  ["integers-negatives", "number-line"],
  ["fraction-meaning", "fraction-bar"],
  ["fraction-add-sub", "fraction-bar"],
  ["fraction-mul-div", "fraction-bar"],
  ["decimal-place-ops", "number-line"],
  ["fractions-decimals-conv", "fraction-bar"],
  ["signed-arithmetic", "number-line"],
  ["ratios-rates", "tape-diagram"],
  ["proportions", "tape-diagram"],
  ["percent-basics", "tape-diagram"],
  ["percent-change", "tape-diagram"],
  ["word-problem-modeling", "tape-diagram"],
  ["exponents-roots", "tape-diagram"],
] as const;

function expectTextInset(svg: Element | null, margin: number) {
  expect(svg).toBeTruthy();
  const parts = (svg?.getAttribute("viewBox") ?? "").split(" ").map(Number);
  const width = parts[2] ?? 0;
  const height = parts[3] ?? 0;
  expect(height).toBeLessThanOrEqual(240);
  expect(svg?.getAttribute("class")).toContain("mt-3 w-full max-w-[240px]");
  expect(svg?.getAttribute("fill")).toBe("none");
  const texts = [...(svg?.querySelectorAll("text") ?? [])];
  expect(texts.length).toBeGreaterThan(0);
  for (const text of texts) {
    const x = Number(text.getAttribute("x"));
    const y = Number(text.getAttribute("y"));
    const label = text.textContent ?? "";
    expect(x, label).toBeGreaterThanOrEqual(margin);
    expect(y, label).toBeGreaterThanOrEqual(margin);
    expect(x, label).toBeLessThanOrEqual(width - margin);
    expect(y, label).toBeLessThanOrEqual(height - margin);
  }
}

function textNodes(container: HTMLElement): string[] {
  return [...container.querySelectorAll("text")].map((node) => (node.textContent ?? "").trim());
}

describe("foundational figures", () => {
  it("draws ticks, an unlabeled landing, and a labeled hop on a number line", () => {
    const { container } = render(
      <TeachVisual
        visual={{
          kind: "number-line",
          min: -4,
          max: 4,
          zero: true,
          points: [{ at: -4, label: "-4" }],
          hop: { from: -4, to: 3, label: "+7" },
        }}
      />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("viewBox")).toMatch(/^0 0 320 /);
    expect(svg?.getAttribute("class")).toContain("block h-auto w-full max-w-full");
    expect(svg?.getAttribute("aria-label")).toMatch(/Number line from -4 to 4/);
    expect(svg?.getAttribute("aria-label")).toMatch(/hop labeled \+7/);
    expect(svg?.getAttribute("aria-label")).not.toMatch(/hop labeled 3/);
    // axis plus ticks at each integer from -4 through 4
    expect(container.querySelectorAll("line").length).toBe(10);
    expect(container.querySelectorAll("circle").length).toBe(2);
    expect(container.querySelector("path")).toBeTruthy();
    const texts = textNodes(container);
    expect(texts).toContain("-4");
    expect(texts).toContain("0");
    expect(texts).toContain("+7");
    expect(texts).not.toContain("3");
  });

  it("keeps a hop that lands on zero unlabeled", () => {
    const { container } = render(
      <TeachVisual
        visual={{
          kind: "number-line",
          min: -5,
          max: 1,
          zero: true,
          points: [{ at: -4, label: "-4" }],
          hop: { from: -4, to: 0, label: "+4" },
        }}
      />,
    );
    const texts = textNodes(container);
    expect(texts).toContain("-4");
    expect(texts).toContain("+4");
    expect(texts).not.toContain("0");
    expect(container.querySelectorAll("circle").length).toBe(2);
  });

  it("draws 36 fraction cells and does not collapse 12/36 into 12/12", () => {
    const { container } = render(
      <TeachVisual
        visual={{ kind: "fraction-bar", bars: [{ parts: 36, filled: 12, label: "12/36" }] }}
      />,
    );
    const rects = [...container.querySelectorAll("rect")];
    expect(rects).toHaveLength(36);
    expect(rects.filter((rect) => rect.getAttribute("fill") === "var(--accent-bg-strong)")).toHaveLength(12);
    expect(rects[0]?.getAttribute("stroke-width")).toBe("0.75");
    const aria = container.querySelector("svg")?.getAttribute("aria-label") ?? "";
    expect(aria).toMatch(/12 of 36/);
    expect(aria).not.toMatch(/12 of 12/);
    expect(textNodes(container)).toContain("12/36");
  });

  it("draws two fraction bars across the same outer width", () => {
    const { container } = render(
      <TeachVisual
        visual={{
          kind: "fraction-bar",
          bars: [
            { parts: 3, filled: 1, label: "1/3" },
            { parts: 4, filled: 1, label: "1/4" },
          ],
        }}
      />,
    );
    const rects = [...container.querySelectorAll("rect")];
    expect(rects).toHaveLength(7);
    const right = (rect: Element) =>
      Number(rect.getAttribute("x")) + Number(rect.getAttribute("width"));
    expect(right(rects[2]!)).toBeCloseTo(right(rects[6]!), 2);
    expect(Number(rects[0]?.getAttribute("x"))).toBeCloseTo(Number(rects[3]?.getAttribute("x")), 2);
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toMatch(/1 of 3/);
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toMatch(/1 of 4/);
  });

  it("draws one rectangle per tape segment", () => {
    const { container } = render(
      <TeachVisual
        visual={{
          kind: "tape-diagram",
          whole: "80",
          segments: [
            { size: 15, label: "15%" },
            { size: 85, label: "85%" },
          ],
          compare: "part of the whole",
        }}
      />,
    );
    expect(container.querySelectorAll("rect")).toHaveLength(2);
    const texts = textNodes(container);
    expect(texts).toEqual(expect.arrayContaining(["80", "15%", "85%", "part of the whole"]));
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toMatch(/Tape diagram of 80/);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toMatch(/^0 0 320 /);
  });

  it("renders every foundational learn card through TeachVisual", () => {
    for (const [id, kind] of FOUNDATIONAL_FIGURES) {
      const diagram = getNode(id)?.diagram;
      expect(diagram?.kind, id).toBe(kind);
      const view = render(<TeachVisual visual={diagram!} />);
      const svg = view.container.querySelector("svg");
      expect(svg?.getAttribute("role")).toBe("img");
      expect(svg?.getAttribute("viewBox")).toMatch(/^0 0 320 /);
      expect(svg?.getAttribute("class")).toContain("block h-auto w-full max-w-full");
      expect(svg?.getAttribute("aria-label")?.length ?? 0).toBeGreaterThan(8);
      const html = view.container.innerHTML;
      expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}/);
      expect(html).not.toContain("currentColor");
      expect(html).not.toContain("$");
      cleanup();
    }
  });

  it("keeps practice answers off foundational drill figures", () => {
    const nodes = ["integers-negatives", "fraction-meaning", "fraction-add-sub", "percent-basics"] as const;
    for (const nodeId of nodes) {
      for (let seed = 1; seed <= 15; seed += 1) {
        const problem = generateProblem(nodeId, seed);
        expect(problem.diagram, `${nodeId} ${seed}`).toBeTruthy();
        const view = render(<TeachVisual visual={problem.diagram!} />);
        expect(textNodes(view.container), `${nodeId} seed ${seed} answer ${problem.answer}`).not.toContain(
          problem.answer,
        );
        const html = view.container.innerHTML;
        expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}/);
        expect(html).not.toContain("currentColor");
        expect(html).not.toContain("$");
        cleanup();
      }
    }

    const dense = generateProblem("fraction-meaning", 30);
    expect(dense.diagram?.kind).toBe("fraction-bar");
    if (dense.diagram?.kind === "fraction-bar") {
      expect(dense.diagram.bars[0]?.parts).toBe(36);
      expect(dense.diagram.bars[0]?.filled).toBe(30);
      const view = render(<TeachVisual visual={dense.diagram} />);
      expect(view.container.querySelectorAll("rect")).toHaveLength(36);
      expect(view.container.querySelector("rect")?.getAttribute("stroke-width")).toBe("0.75");
      expect(textNodes(view.container)).not.toContain(dense.answer);
      cleanup();
    }
  });

  it("foundational figures stay free of client hooks and hardcoded colors", () => {
    const source = readFileSync(join(process.cwd(), "src/features/stem/FoundationalFigures.tsx"), "utf8");
    expect(source).not.toContain("use client");
    expect(source).not.toMatch(/\buse[A-Z]/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain("currentColor");
  });

  it("lets a lesson diagram shrink to its column", () => {
    const { container } = render(
      <LessonDiagram diagram={{ kind: "number-line", min: 0, max: 4, zero: true }} />,
    );
    const wrap = container.firstElementChild;
    expect(wrap?.className).toContain("w-full");
    expect(wrap?.className).toContain("min-w-0");
    expect(wrap?.className).toContain("max-w-full");
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toMatch(/^0 0 320 /);
  });

  it("defines all Lamplight SVG semantic tokens and layered border defaults in globals.css", () => {
    const cssSource = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    for (const token of [
      "--accent-bg:",
      "--accent-bg-strong:",
      "--text-heading:",
      "--text-muted:",
      "--text-subtle:",
      "--bg-sunken:",
      "--bg-panel:",
      "--rule:",
      "--rule-strong:",
      "--accent-border:",
    ]) {
      expect(cssSource).toContain(token);
    }
    expect(cssSource).toContain("@custom-variant dark");
    expect(cssSource).toMatch(/@layer base\s*\{[\s\S]*?\*\s*\{[\s\S]*?border-color:\s*var\(--hairline\);/);
  });

  it("preserves natural SVG max-width caps inside LessonDiagram", () => {
    const { container } = render(
      <LessonDiagram diagram={{ kind: "parabola", a: 1, b: -2, c: -3, roots: [-1, 3] }} />,
    );
    const wrap = container.firstElementChild;
    expect(wrap?.className).not.toContain("[&>svg]:max-w-full");
    expect(container.querySelector("svg")?.getAttribute("class")).toContain("max-w-[240px]");
  });
});
