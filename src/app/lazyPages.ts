import { lazy } from "react";

// Simple-Mode-only: the running app routes to just the launchpad (Today) and
// Settings. The full-mode lazy page wrappers were removed when their routes
// were cut in Phase 1.
export const DashboardPage = lazy(() =>
  import("@/features/dashboard/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
export const SettingsPage = lazy(() =>
  import("@/features/settings/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);
