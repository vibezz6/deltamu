import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          ← Simplework
        </Link>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[var(--ink)]">
          Sign in
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Authentication arrives in a later phase. This is a placeholder so the
          flow is wired end to end.
        </p>

        <LoginForm />
      </div>
    </main>
  );
}
