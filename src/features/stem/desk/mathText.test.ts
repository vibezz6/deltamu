import { describe, expect, it } from "vitest";
import { splitMath } from "@/features/stem/desk/mathText";

describe("splitMath", () => {
  it("leaves plain text as a single segment", () => {
    expect(splitMath("Work this on paper.")).toEqual([
      { kind: "text", value: "Work this on paper." },
    ]);
  });

  it("splits inline and display math", () => {
    expect(splitMath("See $|-9|$ then $$x^2$$.")).toEqual([
      { kind: "text", value: "See " },
      { kind: "math", latex: "|-9|", display: false },
      { kind: "text", value: " then " },
      { kind: "math", latex: "x^2", display: true },
      { kind: "text", value: "." },
    ]);
  });

  it("keeps unmatched dollars as text", () => {
    expect(splitMath("cost is $5")).toEqual([{ kind: "text", value: "cost is $5" }]);
  });
});
