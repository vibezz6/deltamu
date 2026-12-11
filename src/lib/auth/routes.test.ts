import { describe, expect, it } from "vitest";
import {
  guardRedirect,
  isAuthRoute,
  isOnboardingRoute,
  isPublicRoute,
} from "./routes";

describe("route predicates", () => {
  it("treats auth entry + callback as auth routes", () => {
    expect(isAuthRoute("/login")).toBe(true);
    expect(isAuthRoute("/signup")).toBe(true);
    expect(isAuthRoute("/auth/callback")).toBe(true);
    expect(isAuthRoute("/learn")).toBe(false);
  });

  it("treats the landing + auth + guest study routes as public", () => {
    expect(isPublicRoute("/")).toBe(true);
    expect(isPublicRoute("/login")).toBe(true);
    expect(isPublicRoute("/auth/callback")).toBe(true);
    expect(isPublicRoute("/dashboard")).toBe(true);
    expect(isPublicRoute("/map")).toBe(true);
    expect(isPublicRoute("/diagnostic")).toBe(true);
    expect(isPublicRoute("/session/place-value")).toBe(true);
    expect(isPublicRoute("/api/health")).toBe(true);
    expect(isPublicRoute("/api/deltamu/sync")).toBe(true);
    expect(isPublicRoute("/learn")).toBe(true);
    expect(isPublicRoute("/learn/integers-absolute-value")).toBe(true);
    expect(isPublicRoute("/review")).toBe(true);
    expect(isPublicRoute("/notes/review")).toBe(true);
    expect(isPublicRoute("/notebook")).toBe(true);
    expect(isPublicRoute("/pins")).toBe(true);
    expect(isPublicRoute("/settings")).toBe(true);
    expect(isPublicRoute("/character")).toBe(true);
    expect(isPublicRoute("/mentor")).toBe(true);
    expect(isPublicRoute("/labs")).toBe(true);
    expect(isPublicRoute("/api/mentor")).toBe(true);
    expect(isPublicRoute("/api/telemetry")).toBe(true);
    expect(isPublicRoute("/notes")).toBe(false);
    expect(isPublicRoute("/onboarding")).toBe(false);
  });

  it("recognises the onboarding route", () => {
    expect(isOnboardingRoute("/onboarding")).toBe(true);
    expect(isOnboardingRoute("/onboarding/step")).toBe(true);
    expect(isOnboardingRoute("/learn")).toBe(false);
  });
});

describe("guardRedirect — no session", () => {
  const base = { hasSession: false, onboardingComplete: false };

  it("allows public routes", () => {
    expect(guardRedirect({ ...base, pathname: "/" })).toBeNull();
    expect(guardRedirect({ ...base, pathname: "/login" })).toBeNull();
    expect(guardRedirect({ ...base, pathname: "/signup" })).toBeNull();
    expect(guardRedirect({ ...base, pathname: "/auth/callback" })).toBeNull();
  });

  it("sends protected routes to /login", () => {
    expect(guardRedirect({ ...base, pathname: "/learn" })).toBeNull();
    expect(guardRedirect({ ...base, pathname: "/notes" })).toBe("/login");
    expect(guardRedirect({ ...base, pathname: "/onboarding" })).toBe("/login");
  });
});

describe("guardRedirect — signed in, onboarding pending", () => {
  const base = { hasSession: true, onboardingComplete: false };

  it("pushes protected routes to /onboarding", () => {
    expect(guardRedirect({ ...base, pathname: "/notes" })).toBe("/onboarding");
  });

  it("lets a pending account still study", () => {
    expect(guardRedirect({ ...base, pathname: "/learn" })).toBeNull();
    expect(guardRedirect({ ...base, pathname: "/dashboard" })).toBeNull();
  });

  it("allows the onboarding route itself", () => {
    expect(guardRedirect({ ...base, pathname: "/onboarding" })).toBeNull();
  });

  it("allows the auth callback to finish", () => {
    expect(guardRedirect({ ...base, pathname: "/auth/callback" })).toBeNull();
  });

  it("bounces auth entry pages to /onboarding", () => {
    expect(guardRedirect({ ...base, pathname: "/login" })).toBe("/onboarding");
    expect(guardRedirect({ ...base, pathname: "/signup" })).toBe("/onboarding");
  });

  it("leaves the public landing reachable", () => {
    expect(guardRedirect({ ...base, pathname: "/" })).toBeNull();
  });
});

describe("guardRedirect — signed in, onboarding complete", () => {
  const base = { hasSession: true, onboardingComplete: true };

  it("allows protected routes", () => {
    expect(guardRedirect({ ...base, pathname: "/learn" })).toBeNull();
    expect(guardRedirect({ ...base, pathname: "/dashboard" })).toBeNull();
  });

  it("bounces auth entry pages to /today", () => {
    expect(guardRedirect({ ...base, pathname: "/login" })).toBe("/today");
    expect(guardRedirect({ ...base, pathname: "/signup" })).toBe("/today");
  });

  it("sends a finished user away from /onboarding is left to the page", () => {
    // The middleware allows /onboarding through; the page itself redirects a
    // finished user to /today (covered by the page, not the guard).
    expect(guardRedirect({ ...base, pathname: "/onboarding" })).toBeNull();
  });
});
