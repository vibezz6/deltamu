import { describe, expect, it } from "vitest";
import {
  formatAuthDisplayLabel,
  parseAuthIdentifier,
  SYNTHETIC_EMAIL_DOMAIN,
} from "./username";

describe("parseAuthIdentifier", () => {
  it("normalizes usernames to lowercase synthetic emails", () => {
    const res = parseAuthIdentifier("  Alex_18  ");
    expect(res).toEqual({
      ok: true,
      kind: "username",
      username: "alex_18",
      email: `alex_18@${SYNTHETIC_EMAIL_DOMAIN}`,
      displayName: "alex_18",
    });
  });

  it("rejects empty or invalid usernames (including synthetic domain spoofing)", () => {
    expect(parseAuthIdentifier("").ok).toBe(false);
    expect(parseAuthIdentifier("ab").ok).toBe(false);
    expect(parseAuthIdentifier("_bad").ok).toBe(false);
    expect(parseAuthIdentifier("has spaces").ok).toBe(false);
    expect(parseAuthIdentifier(`a@${SYNTHETIC_EMAIL_DOMAIN}`).ok).toBe(false);
    expect(parseAuthIdentifier(`bad!name@${SYNTHETIC_EMAIL_DOMAIN}`).ok).toBe(false);
    expect(
      parseAuthIdentifier(`${"a".repeat(30)}@${SYNTHETIC_EMAIL_DOMAIN}`).ok,
    ).toBe(false);
  });

  it("accepts standard email addresses", () => {
    const res = parseAuthIdentifier("Alex@Example.com");
    expect(res).toEqual({
      ok: true,
      kind: "email",
      email: "alex@example.com",
      displayName: "alex",
    });
  });

  it("strips the internal synthetic domain in display labels", () => {
    expect(formatAuthDisplayLabel(`alex@${SYNTHETIC_EMAIL_DOMAIN}`)).toBe("alex");
    expect(formatAuthDisplayLabel("alex@example.com")).toBe("alex@example.com");
    expect(formatAuthDisplayLabel(null)).toBeNull();
  });
});
