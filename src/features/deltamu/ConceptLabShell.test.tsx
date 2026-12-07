// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LabMetricRow } from "./ConceptLabShell";

afterEach(() => {
  cleanup();
});

function expectWrappedReadout(pairs: Array<[string, string]>) {
  const dl = document.querySelector("dl");
  expect(dl).toBeTruthy();
  expect(dl!.className).toContain("grid-cols-1");
  expect(dl!.className).toContain("@[16rem]:grid-cols-2");
  expect(dl!.querySelectorAll("dt")).toHaveLength(pairs.length);
  expect(dl!.querySelectorAll("dd")).toHaveLength(pairs.length);

  for (const [label, value] of pairs) {
    const labelNode = screen.getByText(label);
    const valueNode = screen.getByText(value);
    expect(labelNode.tagName).toBe("DT");
    expect(valueNode.tagName).toBe("DD");
    expect(labelNode.textContent).toBe(label);
    expect(valueNode.textContent).toBe(value);
    expect(labelNode.className).toContain("break-words");
    expect(labelNode.className).toContain("whitespace-normal");
    expect(labelNode.className).not.toContain("truncate");
    expect(valueNode.className).toContain("break-words");
    expect(valueNode.className).toContain("whitespace-normal");
    expect(valueNode.className).not.toContain("truncate");
  }
}

describe("LabMetricRow", () => {
  it("renders a 2-item row in full without truncating", () => {
    render(
      <LabMetricRow
        items={[
          { label: "Power", value: "2^1 = 2", tone: "accent" },
          { label: "Inverse", value: "log₂(2) = 1", tone: "ok" },
        ]}
      />,
    );

    expectWrappedReadout([
      ["Power", "2^1 = 2"],
      ["Inverse", "log₂(2) = 1"],
    ]);
  });

  it("renders a 4-item row in full without truncating", () => {
    render(
      <LabMetricRow
        items={[
          { label: "Power", value: "10^(-2) = 0.01", tone: "accent" },
          { label: "Inverse", value: "log₁₀(0.01) = -2", tone: "ok" },
          { label: "Secant Δy/Δx", value: "2.000", tone: "accent" },
          { label: "Slope gap", value: "0.000", tone: "warn" },
        ]}
      />,
    );

    expectWrappedReadout([
      ["Power", "10^(-2) = 0.01"],
      ["Inverse", "log₁₀(0.01) = -2"],
      ["Secant Δy/Δx", "2.000"],
      ["Slope gap", "0.000"],
    ]);
  });
});
