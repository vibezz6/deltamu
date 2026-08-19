import { describe, it, expect } from "vitest";
import { missKey } from "@/features/stem/selfReport";

describe("selfReport.missKey", () => {
  it("keys an object item by its trimmed, lowercased prompt", () => {
    expect(missKey({ prompt: "  Simplify -3 + 5  " })).toBe("simplify -3 + 5");
  });

  it("keys a plain-string item the same way", () => {
    expect(missKey("Simplify -3 + 5")).toBe("simplify -3 + 5");
  });

  it("treats string and object forms with the same prompt as equal", () => {
    expect(missKey("|x| = 4")).toBe(missKey({ prompt: "|x| = 4", solution: "x = ±4" }));
  });
});
