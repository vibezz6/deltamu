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

  it("does not pair two money amounts as TeX", () => {
    expect(splitMath("1R = $30. 2R = $60")).toEqual([
      { kind: "text", value: "1R = $30. 2R = $60" },
    ]);
    expect(splitMath("dollars = stop_pts × $/pt")).toEqual([
      { kind: "text", value: "dollars = stop_pts × $/pt" },
    ]);
    expect(splitMath("risk $ / account $")).toEqual([
      { kind: "text", value: "risk $ / account $" },
    ]);
    expect(splitMath("~$4k book")).toEqual([{ kind: "text", value: "~$4k book" }]);
  });

  it("renders inline digit math and currency inside TeX without colliding with prose money", () => {
    expect(splitMath("What is the value of the digit $7$ in $4,706$?")).toEqual([
      { kind: "text", value: "What is the value of the digit " },
      { kind: "math", latex: "7", display: false },
      { kind: "text", value: " in " },
      { kind: "math", latex: "4,706", display: false },
      { kind: "text", value: "?" },
    ]);
    expect(splitMath("What is $40\\%$ of $200$?")).toEqual([
      { kind: "text", value: "What is " },
      { kind: "math", latex: "40\\%", display: false },
      { kind: "text", value: " of " },
      { kind: "math", latex: "200", display: false },
      { kind: "text", value: "?" },
    ]);
    expect(splitMath("A $\\$50$ jacket")).toEqual([
      { kind: "text", value: "A " },
      { kind: "math", latex: "\\$50", display: false },
      { kind: "text", value: " jacket" },
    ]);
  });
});
