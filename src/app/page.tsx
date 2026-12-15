import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Layers, Sparkles } from "lucide-react";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import { MathText } from "@/features/stem/desk/StemMath";
import { CALCULUS_TRACK_TIERS, KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";

const NODE_COUNT = KNOWLEDGE_GRAPH.length;

const PILLARS = [
  {
    icon: Compass,
    title: "3-Minute Placement",
    body: "A short adaptive check finds what you already know and opens your exact starting frontier.",
  },
  {
    icon: Layers,
    title: `${NODE_COUNT}-Topic Dependency Map`,
    body: "Every idea connects cleanly from arithmetic foundations through Calculus I — no guesswork on what comes next.",
  },
  {
    icon: Sparkles,
    title: "Calm Study Desk",
    body: "Step-by-step practice, gentle spaced review, and a scratchpad designed for zero mental fog.",
  },
] as const;

const ATLAS = CALCULUS_TRACK_TIERS.map((tier) => ({
  tier,
  label: tier === 9 ? "Calculus I" : TIER_LABELS[tier].title.replace(/^Tier \d+ · /, ""),
}));

export default function LandingPage() {
  return (
    <main className="atelier-canvas min-h-dvh min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto w-full min-w-0 max-w-5xl">
        {/* Minimal single-row top bar */}
        <header className="flex min-w-0 items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
          <Link
            href="/"
            className="inline-flex min-h-10 min-w-0 items-center gap-2 text-[var(--ink)]"
          >
            <span className="atelier-serif text-xl font-semibold tracking-tight text-[var(--accent-text)]">
              Δμ
            </span>
            <span className="truncate text-sm font-medium tracking-tight text-[var(--ink)]">
              DeltaMu
            </span>
          </Link>

          <nav aria-label="Landing" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/today"
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:px-3"
            >
              Open Today
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:px-3"
            >
              Sign in
            </Link>
            <QuickThemeButton />
          </nav>
        </header>

        {/* Sunlit 2-column hero */}
        <div className="mt-10 grid min-w-0 items-center gap-10 sm:mt-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <section className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)] shadow-[var(--sheet-shadow)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
              <span>Basics → Calculus I · {NODE_COUNT} topics</span>
            </p>

            <h1 className="atelier-serif mt-5 max-w-xl text-4xl font-normal leading-[1.08] tracking-tight text-[var(--ink)] text-balance sm:text-[3.125rem]">
              Master math from basics to Calculus — without mental fog.
            </h1>

            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--muted)] sm:text-base">
              A quiet, adaptive math studio that finds your exact starting frontier and keeps every
              concept clear and retrievable.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href="/diagnostic"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Start 3-Min Placement</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>

              <Link
                href="/today"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
              >
                <span>Open Today</span>
              </Link>
            </div>
          </section>

          {/* Friendly, inviting live-looking studio preview */}
          <aside
            aria-label="Live studio preview"
            className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Warm-up · Linear Equations
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                Adaptive placement · Zero judgment
              </span>
            </div>

            <div className="mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-5 text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Solve for x
              </p>
              <div className="mt-2 max-w-full overflow-x-auto text-2xl text-[var(--ink)]">
                <MathText text={"$3x - 7 = 14$"} />
              </div>
            </div>

            <ol className="mt-4 space-y-2 text-sm">
              <li className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5">
                <span className="flex min-w-0 items-baseline gap-2.5">
                  <span className="font-mono text-[11px] font-medium text-[var(--accent-text)]">
                    01
                  </span>
                  <span className="truncate text-[var(--muted)]">Add 7 to both sides</span>
                </span>
                <span className="shrink-0 text-[var(--ink)]">
                  <MathText text={"$3x = 21$"} />
                </span>
              </li>

              <li className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5">
                <span className="flex min-w-0 items-baseline gap-2.5">
                  <span className="font-mono text-[11px] font-medium text-[var(--accent-text)]">
                    02
                  </span>
                  <span className="truncate text-[var(--muted)]">Divide both sides by 3</span>
                </span>
                <span className="shrink-0 font-medium text-[var(--ink)]">
                  <MathText text={"$x = 7$"} />
                </span>
              </li>
            </ol>

            <div className="mt-4 flex items-center justify-between gap-2 rounded-[var(--radius)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ok)]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Cleanly solved</span>
              </span>
              <span className="text-[var(--muted)]">Frontier advances automatically</span>
            </div>
          </aside>
        </div>

        {/* Concise 3-pillar summary */}
        <ul className="mt-14 grid min-w-0 gap-4 sm:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <p className="mt-3 text-[15px] font-semibold text-[var(--ink)]">{title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
            </li>
          ))}
        </ul>

        {/* Quiet 9-tier progression strip */}
        <section aria-label="Curriculum progression" className="mt-10 min-w-0 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
              9-Tier Path · Basics to Calculus I
            </p>
            <Link
              href="/map?view=universe"
              className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-[var(--accent-text)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Explore full map</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <ol className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1">
            {ATLAS.map((item) => (
              <li
                key={item.tier}
                className="min-w-[8.75rem] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2.5"
              >
                <p className="tabular font-mono text-[10px] text-[var(--accent-text)]">
                  {String(item.tier).padStart(2, "0")}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--ink)]">{item.label}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
