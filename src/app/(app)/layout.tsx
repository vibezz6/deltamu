import Link from "next/link";
import { Settings } from "lucide-react";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <Link
            href="/learn"
            className="text-[15px] font-semibold tracking-tight text-[var(--ink)]"
          >
            Simplework
          </Link>

          {/* Settings gear placeholder — wired up in a later phase. */}
          <button
            type="button"
            aria-label="Settings"
            disabled
            title="Settings (coming soon)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Settings className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        {children}
      </main>
    </div>
  );
}
