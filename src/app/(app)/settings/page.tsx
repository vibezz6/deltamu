import type { Metadata } from "next";
import type { ReactNode } from "react";
import { APP_NAME, APP_TAGLINE, APP_VERSION } from "@/lib/app/meta";
import { ThemeToggle } from "@/lib/theme/ThemeToggle";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { AccountSection } from "./AccountSection";
import { DataPrivacySection } from "./DataPrivacySection";
import { Learnv3Toggle } from "./Learnv3Toggle";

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
      email: user.email ?? null,
    };
  } catch {
    return { configured: true, signedIn: false, displayName: "", email: null };
  }
}

export default async function SettingsPage() {
  const viewer = await getViewer();

  return (
    <div className="max-w-2xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Settings
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Preferences &amp; account
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        Quiet controls for how Simplework looks and how your data is handled.
      </p>

      <div className="mt-10 space-y-12">
        <Section
          title="Appearance"
          description="Choose paper, ink, or follow your system. Applied instantly, with no flash on reload."
        >
          <ThemeToggle />
        </Section>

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

        <Section
          title="Lessons"
          description="An optional, experimental layout for the deep-work player."
        >
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">
                New lesson layout
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Render lessons as a five-movement spine instead of the seven-node
                stage rail. The lesson itself is unchanged — only the framing.
              </p>
            </div>
            <Learnv3Toggle />
          </div>
        </Section>

        <Section
          title="Data & privacy"
          description="Your work is yours. Take it with you, or remove it entirely."
        >
          <DataPrivacySection
            configured={viewer.configured}
            signedIn={viewer.signedIn}
          />
        </Section>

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
        </Section>
      </div>
    </div>
  );
}

/** A calm titled block — mono label, optional lead-in, then its controls. */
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
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-medium text-[var(--ink)]">{title}</h2>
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
