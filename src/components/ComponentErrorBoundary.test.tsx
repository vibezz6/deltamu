import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ComponentErrorBoundary } from "@/components/ComponentErrorBoundary";

describe("ComponentErrorBoundary", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders export backup in the fallback UI", () => {
    const boundary = new ComponentErrorBoundary({ children: null, scope: "page" });
    Object.assign(boundary, { state: { hasError: true, error: new Error("boom") } });
    const html = renderToStaticMarkup(boundary.render());
    expect(html).toContain("Export backup");
    expect(html).toContain("Something went wrong in this page");
  });
});
