import { describe, expect, it } from "vitest";
import { resolveLoginNotice } from "./loginNotice";

describe("resolveLoginNotice", () => {
  it("returns confirmed notice when status=confirmed", () => {
    expect(resolveLoginNotice({ status: "confirmed" })).toEqual({
      tone: "info",
      text: "Your email is confirmed. Sign in below to continue.",
    });
  });

  it("returns friendly cross-browser hint for verification_failed", () => {
    const notice = resolveLoginNotice({ error: "verification_failed" });
    expect(notice?.tone).toBe("info");
    expect(notice?.text).toContain("already confirmed");
  });

  it("returns helpful hint for missing_code", () => {
    const notice = resolveLoginNotice({ error: "missing_code" });
    expect(notice?.tone).toBe("info");
    expect(notice?.text).toContain("incomplete or already used");
  });

  it("returns error tone for access_denied or unknown error", () => {
    const notice = resolveLoginNotice({ error: "access_denied" });
    expect(notice?.tone).toBe("error");
    expect(notice?.text).toContain("expired or couldn’t be completed");
  });

  it("uses the first value when query params are arrays", () => {
    expect(
      resolveLoginNotice({
        status: ["confirmed", "other"],
      }),
    ).toEqual({
      tone: "info",
      text: "Your email is confirmed. Sign in below to continue.",
    });

    expect(
      resolveLoginNotice({
        error: ["missing_code", "verification_failed"],
      })?.text,
    ).toContain("incomplete or already used");
  });

  it("returns null when no relevant params are present", () => {
    expect(resolveLoginNotice({})).toBeNull();
    expect(resolveLoginNotice({ status: "", error: "" })).toBeNull();
  });
});
