"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { computeOperativeProfile, type OperativeAttribute } from "./operative";
import { ScoreboardCard } from "./ScoreboardCard";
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

const ACTION =
  "inline-flex min-h-11 items-center border border-[var(--hairline)] px-4 text-sm text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

export function CharacterClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const source = context ?? local;
  const { state, ready, syncMode } = source;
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
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4 border-b border-[var(--hairline)] pb-5">
        <div className="flex min-w-0 items-start gap-4">
          <OperativeCrest />
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">
              OPERATIVE // LVL <span className="tabular">{profile.level}</span>
            </p>
            <h1 className="atelier-serif mt-1 text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
              {profile.rankTitle}
            </h1>
            <p className="mt-2 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
              <span className="h-1.5 w-1.5 bg-[var(--cyan)]" aria-hidden />
              {telemetry}
            </p>
          </div>
        </div>

        <div className="w-full min-w-0 sm:w-72 lg:w-80">
          <div className="mb-2 flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            <span>Experience</span>
            <span className="tabular text-[var(--ink)]">
              {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
            </span>
          </div>
          <SegmentedBar pct={profile.levelProgressPct} label="Experience toward next level" />
        </div>
      </div>

      <div className="grid min-w-0 items-start gap-6 py-5 lg:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:gap-0">
        <div className="min-w-0 lg:pr-7">
          <AttributeRadar attributes={profile.attributes} />
        </div>

        <section aria-label="Mathematical attributes" className="min-w-0 lg:border-l lg:border-[var(--hairline)] lg:pl-7">
          <h2 className="os-kicker text-[var(--muted)]">Attributes</h2>
          <ul className="mt-3 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {profile.attributes.map((attribute) => (
              <li key={attribute.id} className="py-2.5" title={ATTRIBUTE_NOTES[attribute.id]}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm text-[var(--ink)]">{attribute.label}</p>
                  <p className="tabular font-mono text-sm text-[var(--ink)]">{attribute.value}</p>
                </div>
                <div className="mt-1.5 h-px w-full bg-[var(--hairline)]" aria-hidden>
                  <div
                    className="h-px bg-[var(--accent)]"
                    style={{ width: `${Math.max(0, Math.min(100, attribute.value))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid min-w-0 items-start gap-6 border-t border-[var(--hairline)] pt-5 lg:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:gap-0">
        <section aria-label="Mastery badges" className="min-w-0 lg:pr-7">
          <h2 className="os-kicker text-[var(--muted)]">Mastery badges</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-5">
            {profile.badges.map((badge) => (
              <li
                key={badge.id}
                className="flex min-w-0 items-baseline justify-between gap-3 border-b border-[var(--hairline)] py-2"
              >
                <span className="truncate text-sm text-[var(--ink)]">{badge.label}</span>
                <span
                  className={
                    badge.earned
                      ? "shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]"
                      : "shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                  }
                >
                  {badge.earned ? "Earned" : "Locked"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="min-w-0 lg:border-l lg:border-[var(--hairline)] lg:pl-7">
          <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} embedded />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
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
      className="mx-auto h-auto w-full max-w-[320px] overflow-hidden"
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
