import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  guardRedirect,
  isOnboardingRoute,
  isPublicRoute,
  LOGIN_PATH,
} from "@/lib/auth/routes";
import {
  isSupabaseConfigured,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "@/lib/supabase/env";

/**
 * Refreshes the Supabase auth session on every matched request AND guards the
 * `(app)` route group:
 *
 *   - no session on a protected route          → /login
 *   - signed in but onboarding not finished     → /onboarding
 *     (study routes are public, so a pending account can still work problems)
 *   - signed in + done, sitting on /login|signup → /dashboard
 *
 * The marketing landing, auth entry, `/auth/*`, and guest study
 * (`/dashboard`, `/learn`, `/review`) stay open. Onboarding itself is
 * reachable so the account flow can complete.
 *
 * When Supabase is NOT configured this is a pure pass-through — the unconfigured
 * app (landing + ConnectSupabaseCard) must keep rendering with no redirects.
 *
 * Lives in `src/` (alongside `app/`) because this project uses a `src`
 * directory; that is the canonical location for Next.js middleware here.
 */
function nextWithPathname(request: NextRequest): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  if (!isSupabaseConfigured()) {
    return nextWithPathname(request);
  }

  const publicRoute = isPublicRoute(pathname);
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));

  if (publicRoute && !hasAuthCookie) {
    return nextWithPathname(request);
  }

  let response = nextWithPathname(request);

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = nextWithPathname(request);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Touch the session so expired tokens are refreshed into the response cookies,
  // and read the (validated) user back for the guard decision.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const needsOnboardingCheck =
    Boolean(user) &&
    (pathname === LOGIN_PATH ||
      pathname === "/signup" ||
      (!publicRoute && !isOnboardingRoute(pathname)));

  let onboardingComplete = false;
  if (user && needsOnboardingCheck) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    onboardingComplete = Boolean(profile?.onboarding_completed_at);
  }

  const target = guardRedirect({
    pathname,
    hasSession: Boolean(user),
    onboardingComplete,
  });

  if (target && target !== request.nextUrl.pathname) {
    const url = request.nextUrl.clone();
    url.pathname = target;
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    // Carry the refreshed auth cookies onto the redirect so the session sticks.
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on everything except Next internals and obvious static assets.
     * Keeps cookie refresh + guards off image/font/asset requests.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
