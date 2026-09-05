"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { signOutAction } from "@/lib/auth/actions";
import {
  updateDisplayNameAction,
  type AccountState,
} from "./actions";

const initialState: AccountState = {};

interface AccountSectionProps {
  configured: boolean;
  signedIn: boolean;
  initialName: string;
  email: string | null;
}

/**
 * Account controls: edit the display name (live, owner-only) and sign out.
 * When there's no connected project / no session, the form degrades to a calm
 * read-only note rather than offering writes that can't land.
 */
export function AccountSection({
  configured,
  signedIn,
  initialName,
  email,
}: AccountSectionProps) {
  const [state, formAction, pending] = useActionState(
    updateDisplayNameAction,
    initialState,
  );

  if (!configured || !signedIn) {
    return (
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        Connect a Supabase project and sign in to set your display name and
        manage your account. The steps live in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">
          SETUP.md
        </code>
        .
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-4">
        <Field label="Display name" hint="Shown in your workspace masthead.">
          {(id) => (
            <Input
              id={id}
              name="display_name"
              type="text"
              autoComplete="name"
              defaultValue={initialName}
              maxLength={60}
              placeholder="e.g. Alex"
              disabled={pending}
            />
          )}
        </Field>

        {email ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Signed in as{" "}
            <span className="text-[var(--ink)]">{email}</span>
          </p>
        ) : null}

        {state.error ? (
          <p
            role="alert"
            className="text-xs leading-relaxed text-red-600 dark:text-red-400"
          >
            {state.error}
          </p>
        ) : null}
        {state.message ? (
          <p
            role="status"
            className="text-xs leading-relaxed text-[var(--accent)]"
          >
            {state.message}
          </p>
        ) : null}

        <Button type="submit" size="sm" loading={pending}>
          Save name
        </Button>
      </form>

      <form
        action={signOutAction}
        className="border-t border-[var(--hairline)] pt-5"
      >
        <Button type="submit" variant="secondary" size="sm">
          Sign out
        </Button>
      </form>
    </div>
  );
}
