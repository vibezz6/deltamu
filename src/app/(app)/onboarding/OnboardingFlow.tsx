"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { completeOnboardingAction, type OnboardingState } from "./actions";

const initialState: OnboardingState = {};

/** The three plain-English promises shown alongside the terms checkbox. */
const PROMISES = [
  {
    title: "On-device first",
    body: "Your working out happens on paper. The app keeps the thread, not a transcript of every keystroke.",
  },
  {
    title: "Your work is private",
    body: "Progress and notes are yours. Only you can see them, guarded row-by-row in the database.",
  },
  {
    title: "We never sell your data",
    body: "No ads, no trackers-for-hire, no quietly handing your study habits to anyone.",
  },
] as const;

/**
 * Two calm steps, one form: (1) read + accept the terms, (2) choose a display
 * name. The terms checkbox lives in React state and gates the "Continue"
 * button; on the final submit a hidden `terms` field travels with the name so
 * the server action can re-check acceptance. No wizard chrome, just two cards.
 */
export function OnboardingFlow({ defaultName }: { defaultName: string }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [accepted, setAccepted] = useState(false);
  const [state, formAction, pending] = useActionState(
    completeOnboardingAction,
    initialState,
  );

  return (
    <div className="mx-auto max-w-lg">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Welcome · step {step} of 2
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        {step === 1 ? "A few quiet ground rules" : "What should we call you?"}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        {step === 1
          ? "How Simplework treats your work. Plain English, no fine print."
          : "This is how your name appears in the workspace. You can keep it simple."}
      </p>

      <form action={formAction} className="mt-8">
        {step === 1 ? (
          <Card density="roomy" className="space-y-6">
            <ul className="space-y-4">
              {PROMISES.map((promise) => (
                <li key={promise.title} className="flex gap-3">
                  <span
                    aria-hidden
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[var(--ink)]">
                      {promise.title}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--muted)]">
                      {promise.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <label className="flex cursor-pointer items-start gap-3 border-t border-[var(--hairline)] pt-5 text-sm leading-relaxed text-[var(--ink)]">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
              />
              <span>
                I’ve read and accept these terms — on-device first, my work
                stays private, and my data is never sold.
              </span>
            </label>

            <Button
              type="button"
              className="w-full"
              disabled={!accepted}
              onClick={() => setStep(2)}
            >
              Continue
            </Button>
          </Card>
        ) : (
          <Card density="roomy" className="space-y-5">
            {/* Acceptance recorded in step 1 travels with the final submit. */}
            <input type="hidden" name="terms" value="accepted" />

            <Field label="Display name" hint="Shown in your workspace.">
              {(id) => (
                <Input
                  id={id}
                  name="display_name"
                  type="text"
                  autoComplete="name"
                  defaultValue={defaultName}
                  maxLength={60}
                  placeholder="e.g. Alex"
                  required
                  autoFocus
                  disabled={pending}
                />
              )}
            </Field>

            {state.error ? (
              <p
                role="alert"
                className="text-xs leading-relaxed text-red-600 dark:text-red-400"
              >
                {state.error}
              </p>
            ) : null}

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(1)}
                disabled={pending}
              >
                Back
              </Button>
              <Button type="submit" className="flex-1" loading={pending}>
                Start studying
              </Button>
            </div>
          </Card>
        )}
      </form>
    </div>
  );
}
