"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import {
  signInAction,
  signUpAction,
  type AuthFormState,
} from "@/lib/auth/actions";

type Mode = "signin" | "signup";

const initialState: AuthFormState = {};

const copy: Record<
  Mode,
  {
    submit: string;
    passwordAutoComplete: string;
    passwordHint?: string;
    switchPrompt: string;
    switchLabel: string;
    switchHref: string;
  }
> = {
  signin: {
    submit: "Sign in",
    passwordAutoComplete: "current-password",
    switchPrompt: "New here?",
    switchLabel: "Create an account",
    switchHref: "/signup",
  },
  signup: {
    submit: "Create account",
    passwordAutoComplete: "new-password",
    passwordHint: "At least 8 characters.",
    switchPrompt: "Already have an account?",
    switchLabel: "Sign in",
    switchHref: "/login",
  },
};

/**
 * Email + password form for both sign-in and sign-up. A `mode` prop swaps the
 * server action and the supporting copy. State (inline error, success message,
 * pending spinner) comes from `useActionState`, so the same markup handles the
 * loading and error paths without extra client state.
 */
export function AuthForm({ mode }: { mode: Mode }) {
  const action = mode === "signup" ? signUpAction : signInAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const t = copy[mode];

  return (
    <div className="mt-7 space-y-5">
      <form action={formAction} className="space-y-4" noValidate>
        <Field
          label="Username or email"
          hint={
            mode === "signup"
              ? "3–24 letters/numbers (no email needed) — or use your email."
              : undefined
          }
        >
          {(id) => (
            <Input
              id={id}
              name="identifier"
              type="text"
              placeholder="alex  or  you@example.com"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              required
              disabled={pending}
              className="atelier-field min-h-11 rounded-[var(--radius)] border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--ink)] shadow-none outline-none transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus-visible:shadow-none"
            />
          )}
        </Field>

        <Field label="Password" hint={t.passwordHint}>
          {(id) => (
            <Input
              id={id}
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete={t.passwordAutoComplete}
              required
              minLength={mode === "signup" ? 8 : undefined}
              disabled={pending}
              className="atelier-field min-h-11 rounded-[var(--radius)] border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--ink)] shadow-none outline-none transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus-visible:shadow-none"
            />
          )}
        </Field>

        {state.error ? (
          <p
            role="alert"
            className="rounded-[var(--radius)] border border-[var(--warn)]/35 bg-[color-mix(in_srgb,var(--warn)_8%,var(--surface))] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--warn)]"
          >
            {state.error}
          </p>
        ) : null}

        {state.message ? (
          <p
            role="status"
            className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]"
          >
            {state.message}
          </p>
        ) : null}

        <Button
          type="submit"
          className="min-h-11 w-full rounded-[var(--radius)] bg-[var(--accent)] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          loading={pending}
        >
          {t.submit}
        </Button>
      </form>

      <p className="text-center text-xs text-[var(--muted)]">
        {t.switchPrompt}{" "}
        <Link
          href={t.switchHref}
          className="font-medium text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-2 transition-colors hover:text-[var(--accent-text)] hover:decoration-[var(--accent)]"
        >
          {t.switchLabel}
        </Link>
      </p>
    </div>
  );
}
