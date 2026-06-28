import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `env.ts` reads NEXT_PUBLIC_* into module-scope constants, so each case resets
 * the module registry and re-imports after mutating process.env.
 */
describe("isSupabaseConfigured", () => {
  const original = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  afterEach(() => {
    process.env = { ...original };
  });

  it("is false when both public vars are unset", async () => {
    const { isSupabaseConfigured } = await import("./env");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("is false when only the URL is set", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    const { isSupabaseConfigured } = await import("./env");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("is false when only the anon key is set", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    const { isSupabaseConfigured } = await import("./env");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("is true when both public vars are set", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    const { isSupabaseConfigured } = await import("./env");
    expect(isSupabaseConfigured()).toBe(true);
  });
});
