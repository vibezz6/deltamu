import { Card } from "@/components/ui/Card";

/**
 * Calm boot state shown on auth surfaces when Supabase is not yet connected.
 * No crash, no stack trace — just the few steps to wire a project up. The
 * marketing landing keeps working regardless; this only gates auth flows.
 */
export function ConnectSupabaseCard() {
  return (
    <Card density="roomy" className="space-y-5">
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Setup
        </p>
        <h2 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
          Connect Supabase to continue
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Accounts and saved work need a Supabase project. It takes a couple of
          minutes on the free tier — the steps live in{" "}
          <code className="font-mono text-[0.85em] text-[var(--ink)]">
            SETUP.md
          </code>
          .
        </p>
      </div>

      <ol className="space-y-2.5 text-sm leading-relaxed text-[var(--muted)]">
        <li className="flex gap-3">
          <span className="tabular shrink-0 font-mono text-[11px] text-[var(--accent)]">
            01
          </span>
          <span>
            Create a free project at{" "}
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-2 transition-colors hover:decoration-[var(--accent)]"
            >
              supabase.com/dashboard
            </a>
            .
          </span>
        </li>
        <li className="flex gap-3">
          <span className="tabular shrink-0 font-mono text-[11px] text-[var(--accent)]">
            02
          </span>
          <span>
            Copy the Project URL and anon key into{" "}
            <code className="font-mono text-[0.85em] text-[var(--ink)]">
              .env.local
            </code>
            .
          </span>
        </li>
        <li className="flex gap-3">
          <span className="tabular shrink-0 font-mono text-[11px] text-[var(--accent)]">
            03
          </span>
          <span>
            Apply the migrations in{" "}
            <code className="font-mono text-[0.85em] text-[var(--ink)]">
              supabase/migrations
            </code>
            , then restart the dev server.
          </span>
        </li>
      </ol>

      <p className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        The landing page works without this · sign-in returns once connected
      </p>
    </Card>
  );
}
