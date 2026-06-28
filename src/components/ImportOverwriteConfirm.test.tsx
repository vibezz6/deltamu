import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ImportOverwriteConfirm } from "@/components/ImportOverwriteConfirm";

describe("ImportOverwriteConfirm", () => {
  it("renders key preview and disabled import until acknowledged", () => {
    const html = renderToStaticMarkup(
      <ImportOverwriteConfirm
        open
        title="Import backup"
        keys={["learnv2_progress", "learnv2_preferences"]}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(html).toContain("Import backup");
    expect(html).toContain("learnv2_progress");
    expect(html).toContain("overwrite local data");
    expect(html).toContain("disabled");
  });
});
