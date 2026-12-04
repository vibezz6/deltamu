export const SYNTHETIC_EMAIL_DOMAIN = "users.deltamu.app";

export type ParsedAuthIdentifier =
  | {
      ok: true;
      kind: "username";
      username: string;
      email: string;
      displayName: string;
    }
  | {
      ok: true;
      kind: "email";
      email: string;
      displayName: string;
    }
  | {
      ok: false;
      error: string;
    };

const USERNAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,23}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Parse a login/signup identifier that may be either a plain username (e.g.
 * "alex") or a standard email address. Usernames map deterministically to
 * `<username>@users.deltamu.app` so Supabase Auth + RLS work without requiring
 * an email inbox.
 */
export function parseAuthIdentifier(raw: string): ParsedAuthIdentifier {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a username or email." };
  }

  if (trimmed.includes("@")) {
    const email = trimmed.toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return { ok: false, error: "Enter a valid email address or username." };
    }
    const localPart = email.split("@")[0] ?? email;
    const isSynthetic = email.endsWith(`@${SYNTHETIC_EMAIL_DOMAIN}`);
    if (isSynthetic) {
      if (!USERNAME_RE.test(localPart)) {
        return {
          ok: false,
          error:
            "Username must be 3–24 characters using letters, numbers, dashes, or underscores.",
        };
      }
      return {
        ok: true,
        kind: "username",
        username: localPart,
        email,
        displayName: localPart,
      };
    }
    return {
      ok: true,
      kind: "email",
      email,
      displayName: localPart,
    };
  }

  if (!USERNAME_RE.test(trimmed)) {
    return {
      ok: false,
      error:
        "Username must be 3–24 characters using letters, numbers, dashes, or underscores.",
    };
  }

  const username = trimmed.toLowerCase();
  return {
    ok: true,
    kind: "username",
    username,
    email: `${username}@${SYNTHETIC_EMAIL_DOMAIN}`,
    displayName: username,
  };
}

/**
 * Strip the internal `@users.deltamu.app` suffix before showing a viewer name
 * or account email in the UI.
 */
export function formatAuthDisplayLabel(
  emailOrName: string | null | undefined,
): string | null {
  if (!emailOrName) return null;
  const suffix = `@${SYNTHETIC_EMAIL_DOMAIN}`;
  if (emailOrName.toLowerCase().endsWith(suffix)) {
    return emailOrName.slice(0, -suffix.length);
  }
  return emailOrName;
}
