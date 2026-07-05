import { describe, expect, it, vi } from "vitest";
import {
  checkDashboardRedirect,
  checkRoot,
  normalizeBaseUrl,
} from "./prod-smoke.mjs";

const response = (status, location = null) =>
  new Response(null, {
    status,
    headers: location ? { location } : undefined,
  });

describe("prod-smoke", () => {
  it("normalizes the smoke target URL", () => {
    expect(normalizeBaseUrl("https://example.test/")).toBe("https://example.test");
    expect(normalizeBaseUrl("https://example.test/nested//")).toBe("https://example.test/nested");
  });

  it("accepts a healthy root response", async () => {
    const fetchImpl = vi.fn(async () => response(200));
    await expect(checkRoot("https://example.test", fetchImpl)).resolves.toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledWith("https://example.test/", { redirect: "manual" });
  });

  it("rejects a non-200 root response", async () => {
    const fetchImpl = vi.fn(async () => response(503));
    await expect(checkRoot("https://example.test", fetchImpl)).rejects.toThrow(
      "Expected / to return 200, got 503",
    );
  });

  it("accepts a dashboard redirect to login", async () => {
    const fetchImpl = vi.fn(async () => response(307, "/login"));
    await expect(checkDashboardRedirect("https://example.test", fetchImpl)).resolves.toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledWith("https://example.test/dashboard", { redirect: "manual" });
  });

  it("rejects a dashboard response that is not a login redirect", async () => {
    const fetchImpl = vi.fn(async () => response(200));
    await expect(checkDashboardRedirect("https://example.test", fetchImpl)).rejects.toThrow(
      "Expected /dashboard to redirect to /login, got 200 location=<none>",
    );
  });
});
