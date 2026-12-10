"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { computeOperativeProfile, type OperativeAttribute } from "./operative";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { useDeltaMuState } from "./useDeltaMuState";

const ATTRIBUTE_NOTES: Record<string, string> = {
  "algebraic-fluency": "Share of algebra topics already mastered.",
  "analytical-speed": "Correct answers that landed in the fast or steady band.",
  "retention-stability": "Average FIRe retrievability across mastered topics.",
  "geometric-trig-insight": "Share of geometry and trigonometry topics mastered.",
  "calculus-readiness": "Portion of the calculus track already mastered.",
};

const RADAR_LABELS = ["Fluency", "Speed", "FIRe", "Geometry", "Calculus"] as const;

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"] as const;

const ACTION =
  "inline-flex min-h-11 items-center border border-[var(--hairline)] px-4 text-sm text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

export function CharacterClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const source = context ?? local;
  const { state, ready } = source;
  const now = ready ? Date.now() : 0;
  const [telemetry, setTelemetry] = useState<"cloud" | "local">("local");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/telemetry")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { source?: string; authenticated?: boolean } | null) => {
        if (cancelled || !body) return;
        setTelemetry(body.source === "supabase" && body.authenticated ? "cloud" : "local");
      })
      .catch(() => {
        if (!cancelled) setTelemetry("local");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  const profile = computeOperativeProfile(state, now);

  return (
    <div className="min-w-0">
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)] lg:gap-16">
        <div className="min-w-0 space-y-8">
          <div className="flex min-w-0 items-start gap-4">
            <OperativeCrest />
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                OPERATIVE // LVL <span className="tabular">{profile.level}</span>
              </p>
              <h1 className="mt-1 font-display text-2xl text-[var(--ink)]">{profile.rankTitle}</h1>
              <p className="mt-3 inline-flex items-center gap-2 border border-[var(--hairline)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                <span className="h-1.5 w-1.5 bg-[var(--cyan)]" aria-hidden />
                {telemetry}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              <span>Experience</span>
              <span className="tabular text-[var(--ink)]">
                {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
              </span>
            </div>
            <SegmentedBar pct={profile.levelProgressPct} label="Experience toward next level" />
          </div>

          <AttributeRadar attributes={profile.attributes} />
        </div>

        <div className="min-w-0 space-y-10">
          <section aria-label="Mathematical attributes">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">Attributes</h2>
            <ul className="mt-4 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
              {profile.attributes.map((attribute) => (
                <li key={attribute.id} className="py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm text-[var(--ink)]">{attribute.label}</p>
                    <p className="tabular font-mono text-sm text-[var(--ink)]">{attribute.value}</p>
                  </div>
                  <div className="mt-2 h-1 w-full bg-[var(--hairline)]" aria-hidden>
                    <div
                      className="h-full bg-[var(--accent)]"
                      style={{ width: `${Math.max(0, Math.min(100, attribute.value))}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--muted)]">
                    {ATTRIBUTE_NOTES[attribute.id] ?? "Measured from the live mastery record."}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Mastery badges">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">Mastery badges</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
              {profile.badges.map((badge) => (
                <li key={badge.id} className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                    {badge.earned ? "Earned" : "Locked"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink)]">{badge.label}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Tier progress">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
              Tier I–IX
            </h2>
            <ol className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-9">
              {profile.tierProgress.map((row) => (
                <li key={row.tier} className="min-w-0">
                  <p className="font-mono text-[11px] text-[var(--muted)]">{ROMAN[row.tier] ?? row.tier}</p>
                  <p className="tabular mt-2 font-mono text-[11px] text-[var(--ink)]">
                    {row.mastered}/{row.total}
                  </p>
                  <span
                    className={
                      row.state === "complete"
                        ? "mt-2 block h-px w-full bg-[var(--cyan)]"
                        : row.state === "active"
                          ? "mt-2 block h-px w-full bg-[var(--accent)]"
                          : "mt-2 block h-px w-full bg-[var(--hairline)]"
                    }
                  />
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-2">
        <Link href="/diagnostic" className={ACTION}>
          Calibrate via Diagnostic
        </Link>
        <Link href="/today" className={ACTION}>
          Return to Command Center
        </Link>
        <Link href="/map?view=universe" className={ACTION}>
          Open Full Universe
        </Link>
      </div>
    </div>
  );
}

function AttributeRadar({ attributes }: { attributes: OperativeAttribute[] }) {
  const cx = 180;
  const cy = 168;
  const radius = 86;
  const labelRadius = 112;
  const rings = [0.25, 0.5, 0.75, 1];

  const at = (index: number, distance: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5;
    return [cx + distance * Math.cos(angle), cy + distance * Math.sin(angle)] as const;
  };
  const ring = (scale: number) =>
    Array.from({ length: 5 }, (_, index) => {
      const [x, y] = at(index, radius * scale);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  const valueRing = attributes
    .map((attribute, index) => {
      const [x, y] = at(index, radius * (Math.max(0, Math.min(100, attribute.value)) / 100));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 360 330"
      className="h-auto w-full max-w-[360px] overflow-hidden"
      role="img"
      aria-label="Attribute radar"
    >
      {rings.map((scale) => (
        <polygon key={scale} points={ring(scale)} fill="none" stroke="var(--hairline)" strokeWidth="1" />
      ))}
      {Array.from({ length: 5 }, (_, index) => {
        const [x, y] = at(index, radius);
        return <line key={index} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--hairline)" />;
      })}
      <polygon points={valueRing} fill="var(--cyan)" opacity="0.22" stroke="none" />
      <polygon points={valueRing} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
      {attributes.map((attribute, index) => {
        const [x, y] = at(index, radius * (Math.max(0, Math.min(100, attribute.value)) / 100));
        return <circle key={attribute.id} cx={x} cy={y} r="3" fill="var(--cyan)" />;
      })}
      {RADAR_LABELS.map((label, index) => {
        const [x, y] = at(index, labelRadius);
        const anchor = index === 0 ? "middle" : index < 3 ? "start" : "end";
        return (
          <text
            key={label}
            x={x}
            y={y}
            textAnchor={anchor}
            dominantBaseline="middle"
            fill="var(--muted)"
            fontSize="11"
            fontFamily="ui-monospace, monospace"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

function SegmentedBar({ pct, label }: { pct: number; label: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * 12);
  return (
    <div className="flex gap-0.5" role="img" aria-label={label}>
      {Array.from({ length: 12 }, (_, index) => (
        <span
          key={index}
          className={index < filled ? "h-2 flex-1 bg-[var(--accent)]" : "h-2 flex-1 bg-[var(--hairline)]"}
        />
      ))}
    </div>
  );
}

function OperativeCrest() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden>
      <polygon points="32,4 58,18 58,46 32,60 6,46 6,18" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <polygon points="32,14 48,23 48,41 32,50 16,41 16,23" fill="none" stroke="var(--ink)" strokeWidth="1" />
      <circle cx="32" cy="32" r="4" fill="none" stroke="var(--cyan)" strokeWidth="1.5" />
      <path d="M32 8 V18 M32 46 V56 M10 32 H22 M42 32 H54" fill="none" stroke="var(--ink)" strokeWidth="1" />
    </svg>
  );
}
