import { describe, expect, it } from "vitest";
import { legacyOpen } from "@/features/prep/gate";

describe("legacy gate", () => {
  it("stays hidden unless explicitly opted in", () => {
    expect(legacyOpen(null)).toBe(false);
    expect(legacyOpen(undefined)).toBe(false);
    expect(legacyOpen("0")).toBe(false);
    expect(legacyOpen("")).toBe(false);
    expect(legacyOpen("1")).toBe(true);
  });
});
