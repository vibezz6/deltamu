"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { generateMentorBriefing, toPlainMath } from "./mentorEngine";
import { computeOperativeProfile } from "./operative";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { useDeltaMuState } from "./useDeltaMuState";

const ATTRIBUTE_NOTES: Record<string, string> = {
  "algebraic-fluency": "Share of pre-algebra, linear, and algebra II topics already mastered.",
  "analytical-speed": "How often a correct answer landed in the fast or steady fluency band.",
  "retention-stability": "Average FIRe retrievability across every mastered topic.",
  "geometric-trig-insight": "Share of geometry and trigonometry topics already mastered.",
  "calculus-readiness": "Portion of the calculus track that is already mastered.",
};

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"] as const;

const ACTION =
  "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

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
  const briefing = generateMentorBriefing(state, now);

  return (
    <div className="min-w-0 space-y-6">
      <header className="os-frame os-frame-focal p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <OperativeCrest />
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                OPERATIVE // LVL <span className="tabular">{profile.level}</span>
              </p>
              <h1 className="mt-1 font-display text-2xl text-[var(--ink)]">
                {profile.rankTitle}
              </h1>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                {telemetry === "cloud" ? "CLOUD TELEMETRY VERIFIED" : "LOCAL DEVICE TELEMETRY"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            <p>
              Streak <span className="tabular text-[var(--ink)]">{profile.streakDays}d</span>
            </p>
            <p>
              FIRe retention{" "}
              <span className="tabular text-[var(--ink)]">{profile.avgRetentionPct}%</span>
            </p>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            <span>Experience</span>
            <span className="tabular text-[var(--ink)]">
              {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
            </span>
          </div>
          <SegmentedBar pct={profile.levelProgressPct} label="Experience toward next level" />
        </div>

        <p className="mt-4 max-w-2xl text-sm text-[var(--muted)]">
          <MathText text={toPlainMath(briefing.body)} />
        </p>
        <Link href={briefing.ctaHref} className={`${ACTION} mt-3`}>
          {toPlainMath(briefing.ctaLabel)}
        </Link>
      </header>

      <section aria-label="Mathematical attributes" className="os-frame p-4 sm:p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
          Attributes
        </h2>
        <ul className="mt-4 space-y-4">
          {profile.attributes.map((attribute) => (
            <li key={attribute.id}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm text-[var(--ink)]">{attribute.label}</p>
                <p className="tabular font-mono text-sm text-[var(--ink)]">{attribute.value}</p>
              </div>
              <div className="mt-2 h-1.5 w-full bg-[var(--hairline)]" aria-hidden>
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

      <section aria-label="Tier progress" className="os-frame p-4 sm:p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
          Tier I → Tier IX Calculus Singularity
        </h2>
        <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-9">
          {profile.tierProgress.map((row) => (
            <li
              key={row.tier}
              className="min-w-0 border border-[var(--hairline)] px-1.5 py-2 text-center"
            >
              <p className="font-mono text-[11px] text-[var(--muted)]">
                {ROMAN[row.tier] ?? row.tier}
              </p>
              <p className="tabular mt-1 font-mono text-[10px] text-[var(--ink)]">
                {row.mastered}/{row.total}
              </p>
              <p className="mt-1 truncate text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
                {row.state}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Mastery badges" className="os-frame p-4 sm:p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
          Mastery badges
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profile.badges.map((badge) => (
            <li key={badge.id} className="min-w-0 border border-[var(--hairline)] p-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                {badge.earned ? "Earned" : "Locked"}
              </p>
              <p className="mt-1 text-sm text-[var(--ink)]">{badge.label}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                <MathText text={toPlainMath(badge.detail)} />
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="14 day orbit pulse" className="os-frame p-4 sm:p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
          14D Orbit Pulse
        </h2>
        <ol
          className="mt-4 grid gap-1"
          style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}
        >
          {profile.orbitPulse14d.map((day) => (
            <li
              key={day.dateKey}
              className="min-w-0 overflow-hidden text-center"
              title={`${day.dateKey}: ${day.xp} XP`}
            >
              <div className="flex h-10 items-end justify-center">
                <span
                  className="block w-full max-w-4 bg-[var(--accent)]"
                  style={{ height: `${8 + day.intensity * 8}px` }}
                />
              </div>
              <p className="mt-1 truncate font-mono text-[10px] uppercase text-[var(--muted)]">
                {day.label}
              </p>
              <p className="tabular font-mono text-[10px] text-[var(--ink)]">{day.xp}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap gap-2">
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

function SegmentedBar({ pct, label }: { pct: number; label: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * 20);
  return (
    <div className="flex gap-0.5" role="img" aria-label={label}>
      {Array.from({ length: 20 }, (_, index) => (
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
      <polygon
        points="32,4 58,18 58,46 32,60 6,46 6,18"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1.5"
      />
      <polygon
        points="32,14 48,23 48,41 32,50 16,41 16,23"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1"
      />
      <circle cx="32" cy="32" r="4" fill="none" stroke="var(--cyan)" strokeWidth="1.5" />
      <path
        d="M32 8 V18 M32 46 V56 M10 32 H22 M42 32 H54"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1"
      />
    </svg>
  );
}

