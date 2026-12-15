import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { APP_NAME, APP_TAGLINE, APP_VERSION } from "@/lib/app/meta";
import { PalettePicker } from "@/lib/theme/PalettePicker";
import { ThemeToggle } from "@/lib/theme/ThemeToggle";
import { FlaggedProblemsSection } from "@/features/deltamu/FlaggedProblemsSection";
import { LEGACY_COOKIE, legacyOpen } from "@/features/prep/gate";
import { formatAuthDisplayLabel } from "@/lib/auth/username";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { AccountSection } from "./AccountSection";
import { DataPrivacySection } from "./DataPrivacySection";
import { LegacyToggle } from "./LegacyToggle";

export const metadata: Metadata = {
  title: "Settings",
};

interface Viewer {
  configured: boolean;
  signedIn: boolean;
  displayName: string;
  email: string | null;
}

/**
 * Resolve the current viewer for the account section. Unconfigured or anonymous
 * visitors get a calm, signed-out shape so the page always renders (HTTP 200)
 * with every section visible — writes simply degrade to read-only notes.
 */
async function getViewer(): Promise<Viewer> {
  if (!isSupabaseConfigured()) {
    return { configured: false, signedIn: false, displayName: "", email: null };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { configured: true, signedIn: false, displayName: "", email: null };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();

    return {
      configured: true,
      signedIn: true,
      displayName: profile?.display_name ?? "",
      email: formatAuthDisplayLabel(user.email),
    };
  } catch {
    return { configured: true, signedIn: false, displayName: "", email: null };
  }
}

export default async function SettingsPage() {
  const viewer = await getViewer();
  const jar = await cookies();
  const showLegacy = legacyOpen(jar.get(LEGACY_COOKIE)?.value ?? null);

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl pb-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Settings
      </p>
      <h1 className="atelier-serif mt-2.5 text-3xl leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
        Preferences &amp; account
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        Quiet controls for how DeltaMu looks and how your data is handled.
      </p>

      <nav
        aria-label="Settings sections"
        className="mt-6 flex flex-wrap gap-1.5 border-b border-[var(--hairline)] pb-3 text-sm text-[var(--muted)]"
      >
        <a
          href="#appearance"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] bg-[var(--accent-soft)] px-3 text-sm font-medium text-[var(--accent-text)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Appearance
        </a>
        <a
          href="#account"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] px-3 text-sm outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Account
        </a>
        <a
          href="#data"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] px-3 text-sm outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Data
        </a>
        <a
          href="#flagged"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] px-3 text-sm outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Flagged
        </a>
        <a
          href="#archive"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] px-3 text-sm outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Archive
        </a>
        <a
          href="#about"
          className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] px-3 text-sm outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          About
        </a>
      </nav>

      <div className="mt-8 space-y-6">
        <div id="appearance" className="scroll-mt-20">
          <Section
            title="Appearance"
            description="Choose your Atelier surface mode and light-pink palette. Applied instantly, with no flash on reload."
          >
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div>
                  <h3 className="text-sm font-medium text-[var(--ink)]">Surface Mode</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                    Light · System · Dark
                  </p>
                </div>
                <ThemeToggle />
              </div>

              <div className="space-y-3 border-t border-[var(--hairline)] pt-5">
                <div>
                  <h3 className="text-sm font-medium text-[var(--ink)]">Pink Color Palette</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                    Sakura Pink · Petal Blush · Peony Coral
                  </p>
                </div>
                <PalettePicker />
              </div>
            </div>
          </Section>
        </div>

        <div id="account" className="scroll-mt-20">
          <Section
            title="Account"
            description="How your name appears, and the door out."
          >
            <AccountSection
              configured={viewer.configured}
              signedIn={viewer.signedIn}
              initialName={viewer.displayName}
              email={viewer.email}
            />
          </Section>
        </div>

        <div id="data" className="scroll-mt-20">
          <Section
            title="Data & privacy"
            description="Your work is yours. Take it with you, or remove it entirely."
          >
            <DataPrivacySection
              configured={viewer.configured}
              signedIn={viewer.signedIn}
            />
          </Section>
        </div>

        <div id="flagged" className="scroll-mt-20">
          <Section
            title="Flagged problems"
            description="Problems you flag during practice stay on this device, ready to copy when something looks off."
          >
            <FlaggedProblemsSection />
          </Section>
        </div>

        <div id="archive" className="scroll-mt-20">
          <Section
            title="Legacy archive"
            description="The older catalog. Hidden by default; Prep Track A is the curriculum now."
          >
            <LegacyToggle initial={showLegacy} />
          </Section>
        </div>

        <div id="about" className="scroll-mt-20">
          <Section title="About">
            <dl className="space-y-2 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[var(--muted)]">App</dt>
                <dd className="font-medium text-[var(--ink)]">{APP_NAME}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[var(--muted)]">Version</dt>
                <dd className="tabular font-mono text-[var(--ink)]">
                  {APP_VERSION}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
              {APP_TAGLINE}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Notes live at /notes (URL only, attic) — Today · Review are the
              study path.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Install on this Mac: open this site in Chrome, then menu →
              Cast, Save and Share → Install page as app (or Safari → File →
              Add to Dock). Prep opens in its own window, no store needed.
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}

/** A calm titled block — Whisper-Clean Atelier card. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6">
      <div>
        <h2 className="prep-title">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
