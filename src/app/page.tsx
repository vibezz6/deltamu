import Link from "next/link";
import { ArrowRight, Compass, Flame, Network, RefreshCw, Sparkles } from "lucide-react";
import { KNOWLEDGE_GRAPH } from "@/features/deltamu/graph";

const NODE_COUNT = KNOWLEDGE_GRAPH.length;

const PILLARS = [
  {
    n: "01",
    title: "5-Min Diagnostic",
    body: "Skip what you already know. Pinpoint your exact Knowledge Frontier in 10 adaptive questions.",
    icon: Compass,
  },
  {
    n: "02",
    title: `${NODE_COUNT}-Node Skill Graph`,
    body: "Prerequisite-gated math from Place Value through Calculus & Linear Algebra. Master foundations before moving up.",
    icon: Network,
  },
  {
    n: "03",
    title: "FSRS + FIRe Review",
    body: "Speed + accuracy mastery checks with spaced repetition and implicit prerequisite credit.",
    icon: RefreshCw,
  },
] as const;

const SAMPLE_FEED = [
  { tag: "Start Here", title: "5-Minute Placement Diagnostic", meta: "10 adaptive questions · +25 XP" },
  { tag: "Tier 2 Ready", title: "Fractions & Equivalent Forms", meta: "Core idea + 2 examples · +34 XP" },
  { tag: "Spaced Review", title: "Order of Operations (PEMDAS)", meta: "Retention 82% · +12 XP" },
] as const;

export default function LandingPage() {
  return (
    <main className="flex flex-1 justify-center px-6 py-12 sm:py-20">
      <div className="w-full max-w-4xl">
        <div className="grid gap-10 md:grid-cols-[1.08fr_0.92fr] md:items-center">
          <section>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
              <span className="font-bold text-[var(--accent)]">Δμ</span>
              <span>DeltaMu · Adaptive Math</span>
            </div>

            <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--ink)] sm:text-5xl">
              Master math from the ground up — without wasting time.
            </h1>

            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[var(--muted)]">
              A focused Math Academy–style trainer built on a prerequisite skill graph,
              dynamically generated problems, speed-weighted mastery, and spaced review.
              Works right away on this device or synced with your account.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/diagnostic"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-fg)] transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)]"
              >
                <Compass className="h-4 w-4" aria-hidden />
                <span>Take 5-Min Diagnostic</span>
              </Link>
              <Link
                href="/today"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                <span>Open Today&rsquo;s Feed</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-[var(--muted)]">
              <Link href="/map" className="underline decoration-[var(--hairline)] underline-offset-4 hover:text-[var(--ink)]">
                {`Explore ${NODE_COUNT}-node Knowledge Map`}
              </Link>
              <span>·</span>
              <Link href="/learn" className="underline decoration-[var(--hairline)] underline-offset-4 hover:text-[var(--ink)]">
                Paper-first Desk Sittings
              </Link>
            </div>
          </section>

          <aside
            aria-label="DeltaMu adaptive feed preview"
            className="rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
                Today&rsquo;s Task Feed
              </p>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ok)]">
                <Flame className="h-3.5 w-3.5" aria-hidden />
                <span>50 XP / day</span>
              </span>
            </div>

            <ol className="mt-4 space-y-2.5">
              {SAMPLE_FEED.map((item) => (
                <li
                  key={item.title}
                  className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
                    <Sparkles className="h-3 w-3" aria-hidden />
                    <span>{item.tag}</span>
                  </span>
                  <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
                    {item.meta}
                  </p>
                </li>
              ))}
            </ol>

            <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
              Fresh numbers every problem. Speed + accuracy unlocks the next tier and credits prerequisites automatically.
            </p>
          </aside>
        </div>

        <ul className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-3">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <li key={p.n} className="bg-[var(--surface)] p-5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] tabular-nums text-[var(--accent)]">
                    {p.n}
                  </p>
                  <Icon className="h-4 w-4 text-[var(--muted)]" aria-hidden />
                </div>
                <p className="mt-2 text-[15px] font-semibold text-[var(--ink)]">
                  {p.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                  {p.body}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
