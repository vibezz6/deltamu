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
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-sm border border-[var(--hairline)] bg-[var(--surface)] p-6 sm:p-8">
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          ← DeltaMu
        </Link>

        <h1 className="atelier-serif mt-3 text-3xl tracking-tight text-[var(--ink)]">
          Create your account
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
          {configured
            ? "Pick a username and password to sync your math graph across devices."
            : "Accounts need a Supabase project. Connect one to continue."}
        </p>

        {configured ? (
          <AuthForm mode="signup" />
        ) : (
          <div className="mt-8">
            <ConnectSupabaseCard />
          </div>
        )}
        <p className="mt-6 text-sm leading-relaxed text-[var(--muted)]">
          Just here to study?{" "}
          <Link
            href="/today"
            className="text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
          >
            Continue as a guest
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
