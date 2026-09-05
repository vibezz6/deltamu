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
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          ← Simplework
        </Link>

        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Create your account
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
          {configured
            ? "One quiet workspace for focused study. No streaks, no noise."
            : "Accounts need a Supabase project. Connect one to continue."}
        </p>

        {configured ? (
          <AuthForm mode="signup" />
        ) : (
          <div className="mt-8">
            <ConnectSupabaseCard />
          </div>
        )}
      </div>
    </main>
  );
}
