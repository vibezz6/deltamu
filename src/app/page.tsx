import Link from "next/link";
import { ThemeToggle } from "@/lib/theme/ThemeToggle";
import { MathText } from "@/features/stem/desk/StemMath";
import { CALCULUS_TRACK_TIERS, KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";

const NODE_COUNT = KNOWLEDGE_GRAPH.length;
const POWER = KNOWLEDGE_GRAPH.find((node) => node.id === "derivatives-power-chain");
const POWER_INDEX = KNOWLEDGE_GRAPH.findIndex((node) => node.id === "derivatives-power-chain") + 1;

const PROOF = [
  {
    n: "01",
    title: "63-Node Dependency Universe",
    body: "Every topic sits on a prerequisite graph from place value through Calculus I, with a bonus linear-algebra shelf past the track.",
  },
  {
    n: "02",
    title: "FIRe Spaced Repetition & Diagnostics",
    body: "A short diagnostic places the frontier. FIRe credits mastered prerequisites when a later skill is reviewed.",
  },
  {
    n: "03",
    title: "Tactile Math Workbench & AI Mentor",
    body: "Write mathematics with a keypad, scratchpad, and a calm mentor that names the slip and walks the repair.",
  },
] as const;

const ATLAS = CALCULUS_TRACK_TIERS.map((tier) => ({
  tier,
  label: tier === 9 ? "Calculus I" : TIER_LABELS[tier].title.replace(/^Tier \d+ · /, ""),
}));

export default function LandingPage() {
  return (
    <main className="min-w-0 flex-1 bg-[var(--bg)] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <header className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--hairline)] pb-4">
          <Link href="/" className="order-1 inline-flex min-h-11 min-w-0 items-center gap-2">
            <span className="font-mono text-sm font-bold text-[var(--cyan)]">Δμ</span>
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
              {"// DeltaMu OS"}
            </span>
          </Link>
          <div className="order-2 flex shrink-0 items-center gap-2 sm:order-3">
            <ThemeToggle variant="compact" />
            <Link
              href="/diagnostic"
              className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-[13px] font-semibold whitespace-nowrap text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:px-4 sm:text-sm"
            >
              Start Diagnostic
            </Link>
          </div>
          <nav
            aria-label="Landing"
            className="order-3 flex w-full flex-wrap items-center gap-1 sm:order-2 sm:w-auto sm:flex-1 sm:justify-center"
          >
            <Link
              href="/map?view=universe"
              className="inline-flex min-h-11 items-center px-3 text-sm text-[var(--ink)] hover:text-[var(--cyan)]"
            >
              Atlas
            </Link>
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center px-3 text-sm text-[var(--ink)] hover:text-[var(--cyan)]"
            >
              Command Center
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center px-3 text-sm text-[var(--ink)] hover:text-[var(--cyan)]"
            >
              Sign In
            </Link>
          </nav>
        </header>

        <div className="mt-10 grid min-w-0 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              0 → Calculus I · {NODE_COUNT} connected nodes
            </p>
            <h1 className="atelier-serif mt-4 max-w-xl text-4xl font-normal leading-[1.08] tracking-tight text-[var(--ink)] sm:text-[3.125rem]">
              Chart mathematics from foundations to Calculus I.
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--muted)]">
              An obsidian mathematical operating system: a 63-node universe, diagnostic placement,
              and a study studio that keeps each idea retrievable.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/diagnostic"
                className="inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--accent)] px-6 text-sm font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Start Free Diagnostic</span>
                <span aria-hidden>→</span>
              </Link>
              <Link
                href="/today"
                className="inline-flex min-h-12 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                Enter Command Center
              </Link>
            </div>
            <div className="mt-3">
              <Link
                href="/map?view=universe"
                className="inline-flex min-h-10 items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
              >
                <span>Explore Universe</span>
                <span aria-hidden>→</span>
              </Link>
            </div>
          </section>

          <aside
            aria-label="Live studio preview"
            className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="tabular font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Node {POWER_INDEX} / {NODE_COUNT} · Power Rule &amp; Linearity
              </p>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ok)]">
                Held
              </span>
            </div>

            <div className="mt-3 overflow-hidden border border-[var(--hairline)] bg-[var(--surface-2)] p-3">
              <svg
                viewBox="0 0 320 156"
                className="h-auto w-full"
                role="img"
                aria-label="Parabola y equals x squared with tangent line at (1, 1) showing rise 2 over run 1"
                fill="none"
              >
                <line x1="28" y1="132" x2="296" y2="132" stroke="var(--hairline)" strokeWidth="1" />
                <line x1="76" y1="16" x2="76" y2="142" stroke="var(--hairline)" strokeWidth="1" />
                <text x="292" y="146" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace" textAnchor="end">
                  x
                </text>
                <text x="66" y="24" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace" textAnchor="end">
                  y
                </text>
                <path
                  d="M 42 124 Q 76 136 140 104 T 242 20"
                  stroke="var(--ink)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <line
                  x1="96"
                  y1="142"
                  x2="246"
                  y2="28"
                  stroke="var(--accent)"
                  strokeWidth="1.75"
                />
                <path
                  d="M 152 99 H 206 V 58"
                  stroke="var(--muted)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx="152" cy="99" r="4" fill="var(--accent)" stroke="var(--surface)" strokeWidth="1.5" />
                <text x="142" y="88" fill="var(--accent)" fontSize="10" fontFamily="ui-monospace, monospace" textAnchor="end">
                  (1, 1)
                </text>
                <text x="179" y="113" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace" textAnchor="middle">
                  Δx = 1
                </text>
                <text x="214" y="82" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace" textAnchor="start">
                  Δy = 2
                </text>
              </svg>
            </div>

            <div className="mt-4 max-w-full overflow-x-auto border-y border-[var(--hairline)] py-3 text-center text-[var(--ink)]">
              <MathText text={"$\\dfrac{d}{dx}x^{n}=nx^{n-1}$"} />
              <span className="mt-1.5 block text-sm text-[var(--muted)]">
                <MathText text={"$\\dfrac{d}{dx}(af+bg)=af'+bg'$"} />
              </span>
            </div>
            <p className="sr-only">{POWER?.title}</p>
            <ol className="mt-3.5 space-y-2 text-xs text-[var(--muted)]">
              <li className="flex items-baseline gap-3">
                <span className="font-mono text-[10px] text-[var(--accent)]">01</span>
                <span className="text-[var(--ink)]">Bring the exponent down</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="font-mono text-[10px] text-[var(--accent)]">02</span>
                <span className="text-[var(--ink)]">Reduce the power by one</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="font-mono text-[10px] text-[var(--accent)]">03</span>
                <span className="text-[var(--ink)]">Linearity splits sums and constant factors</span>
              </li>
            </ol>
          </aside>
        </div>

        <ul className="mt-12 grid min-w-0 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-3">
          {PROOF.map((item) => (
            <li key={item.n} className="min-w-0 bg-[var(--surface)] p-5">
              <p className="tabular font-mono text-[11px] text-[var(--cyan)]">{item.n}</p>
              <p className="mt-2 text-[15px] font-semibold text-[var(--ink)]">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{item.body}</p>
            </li>
          ))}
        </ul>

        <div className="mt-8 min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
            9-tier atlas
          </p>
          <ol className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1">
            {ATLAS.map((item) => (
              <li key={item.tier} className="min-w-[9.5rem] shrink-0 border border-[var(--hairline)] bg-[var(--surface)] px-3 py-3">
                <p className="tabular font-mono text-[10px] text-[var(--cyan)]">
                  {String(item.tier).padStart(2, "0")}
                </p>
                <p className="mt-1 text-sm font-medium text-[var(--ink)]">{item.label}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </main>
  );
}
