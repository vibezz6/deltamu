export interface LoginNotice {
  tone: "info" | "error";
  text: string;
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

/**
 * Resolve a plain-English notice banner for `/login` based on query parameters
 * set by `/auth/callback` or Supabase auth redirects.
 */
export function resolveLoginNotice(params: {
  status?: string | string[];
  error?: string | string[];
}): LoginNotice | null {
  const status = first(params.status).trim();
  const error = first(params.error).trim();

  if (status === "confirmed") {
    return {
      tone: "info",
      text: "Your email is confirmed. Sign in below to continue.",
    };
  }

  if (!error) return null;

  if (error === "verification_failed") {
    return {
      tone: "info",
      text: "We couldn’t auto-sign you in from that link (this happens if you opened it in a different browser or mail app). Your email is likely already confirmed — try signing in below.",
    };
  }

  if (error === "missing_code") {
    return {
      tone: "info",
      text: "That confirmation link was incomplete or already used. Try signing in below with your username or email.",
    };
  }

  return {
    tone: "error",
    text: "That email link expired or couldn’t be completed. Try signing in below, or request a new link.",
  };
}
