import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { usePreferences } from "@/stores/preferences";

export function OnboardingModal() {
  const onboardingCompleted = usePreferences((s) => s.onboardingCompleted);
  const completeOnboarding = usePreferences((s) => s.completeOnboarding);
  const [hydrated, setHydrated] = useState(() => usePreferences.persist.hasHydrated());

  useEffect(() => {
    if (hydrated) return;
    return usePreferences.persist.onFinishHydration(() => setHydrated(true));
  }, [hydrated]);

  if (!hydrated || onboardingCompleted) return null;

  const titleId = "onboarding-title";

  return (
    <Modal
      open
      onClose={() => completeOnboarding()}
      closeOnBackdrop={false}
      labelledBy={titleId}
      initialFocus="container"
      panelClassName="max-h-[90vh] overflow-y-auto"
    >
      <h2 id={titleId} className="text-lg font-semibold text-[var(--text-heading)]">
        Welcome to Simplework
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
        A quiet, paper-first workspace for deep-work study. Pick a track — Math, CS, or
        Science — and lock into one focused block.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
        Work one idea at a time, on paper. There&apos;s no live scoreboard and no feed —
        just the next idea, and an honest debrief when you&apos;re done. Everything stays
        on this device.
      </p>
      <Button
        className="mt-6 min-h-11 w-full touch-manipulation"
        onClick={() => completeOnboarding()}
      >
        Get started
      </Button>
    </Modal>
  );
}
