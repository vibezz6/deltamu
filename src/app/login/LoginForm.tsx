"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";

export function LoginForm() {
  return (
    <Card className="mt-8 space-y-4">
      <Field label="Email">
        {(id) => (
          <Input
            id={id}
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            disabled
          />
        )}
      </Field>

      <Button className="w-full" disabled>
        Continue
      </Button>

      <p className="text-center text-xs text-[var(--muted)]">
        Not yet connected — coming in the auth phase.
      </p>
    </Card>
  );
}
