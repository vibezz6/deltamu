import { describe, it, expect } from "vitest";
import { formatRelativeTime } from "@/lib/relativeTime";

const NOW = Date.parse("2026-06-29T12:00:00.000Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H;

describe("formatRelativeTime", () => {
  it("returns null for null / invalid input", () => {
    expect(formatRelativeTime(null, NOW)).toBeNull();
    expect(formatRelativeTime(undefined, NOW)).toBeNull();
    expect(formatRelativeTime("not-a-date", NOW)).toBeNull();
  });

  it("shows 'just now' under a minute", () => {
    expect(formatRelativeTime(ago(0), NOW)).toBe("just now");
    expect(formatRelativeTime(ago(30 * S), NOW)).toBe("just now");
  });

  it("counts minutes and hours", () => {
    expect(formatRelativeTime(ago(90 * S), NOW)).toBe("1m ago");
    expect(formatRelativeTime(ago(59 * M), NOW)).toBe("59m ago");
    expect(formatRelativeTime(ago(1 * H), NOW)).toBe("1h ago");
    expect(formatRelativeTime(ago(23 * H), NOW)).toBe("23h ago");
  });

  it("says 'yesterday', then days / weeks / months / years", () => {
    expect(formatRelativeTime(ago(25 * H), NOW)).toBe("yesterday");
    expect(formatRelativeTime(ago(3 * D), NOW)).toBe("3d ago");
    expect(formatRelativeTime(ago(8 * D), NOW)).toBe("1w ago");
    expect(formatRelativeTime(ago(40 * D), NOW)).toBe("1mo ago");
    expect(formatRelativeTime(ago(400 * D), NOW)).toBe("1y ago");
  });

  it("never shows a future time as negative (clamps to 'just now')", () => {
    expect(formatRelativeTime(new Date(NOW + 5 * M).toISOString(), NOW)).toBe("just now");
  });
});
