import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";
import { ConnectSupabaseCard } from "@/components/ConnectSupabaseCard";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Create account",
};

export default function SignupPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="atelier-canvas flex min-h-dvh flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-20">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)]">
        <Link
          href="/"
          className="inline-flex min-h-9 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <span aria-hidden>←</span>
          <span className="atelier-serif text-sm font-semibold normal-case tracking-normal text-[var(--accent-text)]">
            Δμ
          </span>
          <span>DeltaMu</span>
        </Link>

        <h1 className="atelier-serif mt-3 text-3xl font-normal tracking-tight text-[var(--ink)]">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {configured
            ? "Pick a username and password to sync your math graph across devices."
            : "Accounts need a Supabase project. Connect one to continue."}
        </p>

        {configured ? (
          <AuthForm mode="signup" />
        ) : (
          <div className="mt-7">
            <ConnectSupabaseCard />
          </div>
        )}

        <p className="mt-6 border-t border-[var(--hairline)] pt-5 text-center text-sm text-[var(--muted)]">
          Just here to study?{" "}
          <Link
            href="/today"
            className="font-medium text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--accent-text)] hover:decoration-[var(--accent)]"
          >
            Continue as a guest
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
