/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { MathWorkbench } from "./MathWorkbench";
import type { GeneratedProblem } from "./types";
import type { WorkbenchTab } from "./workbenchPrefs";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(cleanup);

function Harness({
  problemKey,
  graphPreset,
}: {
  problemKey: string;
  graphPreset?: GeneratedProblem["graphPreset"];
}) {
  const [tab, setTab] = useState<WorkbenchTab>("draw");
  return (
    <MathWorkbench
      paper="blank"
      onPaperChange={() => {}}
      problemKey={problemKey}
      tab={tab}
      onTabChange={setTab}
      graphPreset={graphPreset}
    />
  );
}

function openGraph() {
  fireEvent.click(screen.getByRole("tab", { name: "Tools" }));
  fireEvent.click(screen.getByRole("tab", { name: "Graph" }));
}

function field(name: "f(x)" | "g(x)"): HTMLInputElement {
  return screen.getByRole("textbox", { name }) as HTMLInputElement;
}

describe("problem graph presets", () => {
  it("loads a preset, keeps an edit, then resets only when the problem changes", () => {
    const view = render(
      <Harness problemKey="systems-1" graphPreset={{ f: "x+1", g: "-x+3" }} />,
    );
    openGraph();
    expect(field("f(x)").value).toBe("x+1");
    expect(field("g(x)").value).toBe("-x+3");

    fireEvent.change(field("f(x)"), { target: { value: "x+9" } });
    view.rerender(
      <Harness problemKey="systems-1" graphPreset={{ f: "2x+1", g: "-x+4" }} />,
    );
    expect(field("f(x)").value).toBe("x+9");
    expect(field("g(x)").value).toBe("-x+3");

    view.rerender(<Harness problemKey="systems-2" graphPreset={{ f: "2x+1", g: "-x+4" }} />);
    openGraph();
    expect(field("f(x)").value).toBe("2x+1");
    expect(field("g(x)").value).toBe("-x+4");

    view.rerender(<Harness problemKey="plain" />);
    openGraph();
    expect(field("f(x)").value).toBe("");
    expect(field("g(x)").value).toBe("");
  });
});
