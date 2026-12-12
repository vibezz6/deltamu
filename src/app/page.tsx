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

        <div className="mt-10 grid min-w-0 items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--cyan)]">
              0 → Calculus I · {NODE_COUNT} connected nodes
            </p>
            <h1 className="prep-display mt-4 max-w-xl text-4xl leading-[1.05] text-[var(--ink)] sm:text-5xl">
              Chart mathematics from foundations to Calculus I.
            </h1>
            <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-[var(--muted)]">
              An obsidian mathematical operating system: a 63-node universe, diagnostic placement,
              and a study studio that keeps each idea retrievable.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/diagnostic"
                className="inline-flex min-h-12 items-center justify-center bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                Start Free Diagnostic
              </Link>
              <Link
                href="/today"
                className="inline-flex min-h-12 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] px-5 text-[15px] font-medium text-[var(--ink)] hover:border-[var(--accent)]"
              >
                Enter Command Center
              </Link>
              <Link
                href="/map?view=universe"
                className="inline-flex min-h-12 items-center justify-center border border-[var(--hairline)] px-5 text-[15px] font-medium text-[var(--cyan)] hover:border-[var(--cyan)]"
              >
                Explore Universe
              </Link>
            </div>
          </section>

          <aside aria-label="Live studio preview" className="os-frame os-grid min-w-0 p-5 sm:p-6">
            <p className="tabular font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
              Node {POWER_INDEX} / {NODE_COUNT} · Power Rule &amp; Linearity
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">{POWER?.title}</p>
            <div className="mt-4 max-w-full overflow-x-auto border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-3">
              <MathText text={"$\\dfrac{d}{dx}x^{n}=nx^{n-1}$"} />
              <span className="mt-2 block">
                <MathText text={"$\\dfrac{d}{dx}(af+bg)=af'+bg'$"} />
              </span>
            </div>
            <ol className="mt-4 space-y-2 font-mono text-[11px] text-[var(--muted)]">
              <li className="border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2">
                01 · Bring the exponent down
              </li>
              <li className="border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2">
                02 · Reduce the power by one
              </li>
              <li className="border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2">
                03 · Linearity splits sums and constant factors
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
