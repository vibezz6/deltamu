import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Learn",
};

export default function LearnPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Pick a track
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        One subject, studied deeply. More opens up as you go.
      </p>

      <ul className="mt-8 space-y-3">
        <li>
          <Card variant="accent" interactive className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-medium text-[var(--ink)]">Math</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Number sense, fractions, percents, and algebra — one idea at a time.
              </p>
            </div>
            <span className="tabular shrink-0 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
              Ready
            </span>
          </Card>
        </li>
      </ul>

      <p className="mt-6 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        Math only · the lesson player lands in a later phase
      </p>
    </div>
  );
}
