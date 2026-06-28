import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./AppShell";
import { DashboardPage, SettingsPage } from "./lazyPages";
import { AchievementToast } from "@/components/AchievementToast";
import { LevelUpModal } from "@/components/LevelUpModal";
import { OnboardingModal } from "@/components/OnboardingModal";
import { ServiceWorkerUpdateBanner } from "@/components/ServiceWorkerUpdateBanner";
import { ComponentErrorBoundary } from "@/components/ComponentErrorBoundary";
import { PageLoading } from "@/components/ui";
import { VercelObservability } from "@/components/VercelObservability";

function RouteFallback() {
  return <PageLoading />;
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <VercelObservability />
      <ComponentErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Simple-Mode-only: the running app exposes just the launchpad
                (Today) and Settings. Every other (full-mode) entry point is
                cut — any stale deep-link lands back on the launchpad. */}
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
        <AchievementToast />
        <LevelUpModal />
        <OnboardingModal />
        <ServiceWorkerUpdateBanner />
      </ComponentErrorBoundary>
    </BrowserRouter>
  );
}
