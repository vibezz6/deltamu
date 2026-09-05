import type { StackDollarsSpec } from "@/features/stem/sampleLessons";

function money(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/** Four nano stacks vs one micro — dollars at risk, not a chart. */
export function StackDollars({ spec }: { spec: StackDollarsSpec }) {
  const { units, unitDollars, cap, rejectDollars } = spec;
  const stack = units * unitDollars;
  const W = 360;
  const H = 92;
  const unitW = 26;
  const gap = 6;
  const maxH = 58;
  const baseY = 74;
  const nanoH = Math.max(10, (unitDollars / Math.max(cap, unitDollars, 1)) * maxH);
  const microH =
    rejectDollars != null
      ? Math.max(nanoH + 8, (rejectDollars / Math.max(rejectDollars, cap, 1)) * maxH)
      : 0;
  const nanoX0 = 16;
  const microX = 248;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[360px]"
      role="img"
      aria-label={`${units} nanos at $${money(unitDollars)} is $${money(stack)} versus $${money(cap)} cap${
        rejectDollars != null ? `; one micro is $${money(rejectDollars)}` : ""
      }`}
      fill="none"
    >
      {Array.from({ length: units }, (_, i) => {
        const x = nanoX0 + i * (unitW + gap);
        return (
          <rect
            key={i}
            x={x}
            y={baseY - nanoH}
            width={unitW}
            height={nanoH}
            rx={3}
            fill="var(--accent)"
          />
        );
      })}
      <text
        x={nanoX0}
        y={16}
        className="fill-[var(--text-heading)] font-mono text-[10px]"
      >
        {units}×${money(unitDollars)}=${money(stack)}
      </text>
      <text x={nanoX0} y={H - 4} className="fill-[var(--text-heading)] font-mono text-[10px]">
        under ${money(cap)}
      </text>
      {rejectDollars != null ? (
        <>
          <rect
            x={microX}
            y={baseY - microH}
            width={unitW + 14}
            height={microH}
            rx={3}
            fill="var(--ink)"
          />
          <text x={microX} y={16} className="fill-[var(--ink)] font-mono text-[10px]">
            ${money(rejectDollars)} micro
          </text>
        </>
      ) : null}
    </svg>
  );
}
