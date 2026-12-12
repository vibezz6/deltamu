import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";
import { ConnectSupabaseCard } from "@/components/ConnectSupabaseCard";
import { resolveLoginNotice } from "@/lib/auth/loginNotice";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; status?: string | string[] }>;
}) {
  const configured = isSupabaseConfigured();
  const params = await searchParams;
  const notice = resolveLoginNotice(params);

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
          Sign in
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
          {configured
            ? "Sign in with your username or email to pick up on any device."
            : "Sign-in needs a Supabase project. Connect one to continue."}
        </p>

        {configured && notice ? (
          <p
            role={notice.tone === "error" ? "alert" : "status"}
            className={
              notice.tone === "error"
                ? "mt-6 border border-[var(--warn)] bg-[color-mix(in_srgb,var(--warn)_10%,var(--surface))] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--warn)]"
                : "mt-6 border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)]"
            }
          >
            {notice.text}
          </p>
        ) : null}

        {configured ? (
          <AuthForm mode="signin" />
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
