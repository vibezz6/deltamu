/**
 * Pure route-guard helpers for the auth middleware.
 *
 * Kept side-effect free (no Supabase, no Next request) so the guard decision is
 * unit-testable in isolation. The middleware supplies the session + onboarding
 * facts; this module decides where (if anywhere) a request should be sent.
 */

/** Where signed-in, onboarded users land — Today, the Prep front door. */
export const DASHBOARD_PATH = "/today";
/** The lessons catalog (reachable from the masthead as "Lessons"). */
export const LEARN_PATH = "/learn";
/** Where signed-out users are sent from a protected route. */
export const LOGIN_PATH = "/login";
/** The calm post-signup capture (terms + display name). */
export const ONBOARDING_PATH = "/onboarding";

/**
 * Auth entry + callback routes. Always reachable without a session, and never
 * subject to the onboarding gate (the verification callback must complete).
 */
const AUTH_PREFIXES = ["/login", "/signup", "/auth"] as const;

/** True for `/auth/callback`, `/login`, `/signup`, etc. */
export function isAuthRoute(pathname: string): boolean {
  return AUTH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Publicly reachable without a session: marketing, auth, and the study loop.
 * Guest study is first-class — account is only required for notes /
 * settings (cross-device extras).
 */
export function isPublicRoute(pathname: string): boolean {
  if (pathname === "/" || isAuthRoute(pathname)) return true;
  if (pathname === "/dashboard" || pathname === "/today") return true;
  if (pathname === "/map" || pathname.startsWith("/map/")) return true;
  if (pathname === "/diagnostic" || pathname.startsWith("/diagnostic/")) return true;
  if (pathname === "/session" || pathname.startsWith("/session/")) return true;
  if (pathname === "/api/health" || pathname.startsWith("/api/deltamu/") || pathname === "/api/mentor" || pathname === "/api/telemetry") return true;
  if (pathname === "/learn" || pathname.startsWith("/learn/")) return true;
  if (pathname === "/review" || pathname === "/notes/review") return true;
  if (pathname === "/notebook" || pathname === "/pins" || pathname === "/settings" || pathname === "/character" || pathname === "/mentor" || pathname === "/labs" || pathname.startsWith("/labs/")) return true;
  return false;
}

/** True for `/onboarding` (and any nested onboarding step). */
export function isOnboardingRoute(pathname: string): boolean {
  return (
    pathname === ONBOARDING_PATH || pathname.startsWith(`${ONBOARDING_PATH}/`)
  );
}

export interface GuardContext {
  pathname: string;
  hasSession: boolean;
  onboardingComplete: boolean;
}

/**
 * Decide the redirect target for a request, or `null` to let it through.
 *
 * - No session on a protected route        → /login
 * - Signed in but sitting on /login|/signup → /dashboard (or /onboarding if pending)
 * - Signed in, onboarding pending, on a
 *   protected route other than /onboarding  → /onboarding
 * - Otherwise                               → allow
 */
export function guardRedirect(ctx: GuardContext): string | null {
  const { pathname, hasSession, onboardingComplete } = ctx;
  const publicRoute = isPublicRoute(pathname);

  if (!hasSession) {
    return publicRoute ? null : LOGIN_PATH;
  }

  // Signed in: keep them off the sign-in / sign-up entry pages.
  if (pathname === LOGIN_PATH || pathname === "/signup") {
    return onboardingComplete ? DASHBOARD_PATH : ONBOARDING_PATH;
  }

  // On a protected route, force onboarding until it is finished. The onboarding
  // route itself and the auth callback stay reachable so the flow can complete.
  if (!publicRoute && !onboardingComplete && !isOnboardingRoute(pathname)) {
    return ONBOARDING_PATH;
  }

  return null;
}
