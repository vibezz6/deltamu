import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { PlacementGoal } from "@/lib/placement";
import { trackIdForPlacement } from "@/lib/placement";
import { createSafeStorage } from "@/lib/storageSafety";

export type ThemeMode = "dark" | "light" | "system";

/** How hard the app pushes you: gentle nudges, balanced, or unrelenting. */
export type AccountabilityLevel = "gentle" | "standard" | "strict";

/** Calm default UI vs full feature surface. */
export type UiMode = "full" | "simple";
export type StemFocus = "math" | "cs" | "science" | null;

interface PreferencesState {
  theme: ThemeMode;
  focusMode: boolean;
  uiMode: UiMode;
  /** learnv3: the reconceived "bench" Simple Mode (parallel, flagged, off by default). */
  learnv3: boolean;
  stemFocus: StemFocus;
  /** Current STEM lesson ID in deep work block */
  currentPureLessonId: string | null;
  /** Completed lesson IDs in current block */
  completedLessonIds: string[];
  onboardingCompleted: boolean;
  enrolledTrackId: string | null;
  placementGoal: PlacementGoal | null;
  /** ISO date (YYYY-MM-DD) of the target SAT, used for the countdown. */
  satTestDate: string | null;
  accountabilityLevel: AccountabilityLevel;
  setTheme: (theme: ThemeMode) => void;
  toggleFocusMode: () => void;
  setFocusMode: (value: boolean) => void;
  completeOnboarding: () => void;
  completeOnboardingWithPlacement: (goal: PlacementGoal) => void;
  setPlacementGoal: (goal: PlacementGoal) => void;
  setEnrolledTrack: (id: string | null) => void;
  setSatTestDate: (date: string | null) => void;
  setAccountabilityLevel: (level: AccountabilityLevel) => void;
  setUiMode: (mode: UiMode) => void;
  setLearnv3: (value: boolean) => void;
  setStemFocus: (focus: StemFocus) => void;
  setCurrentPureLessonId: (id: string | null) => void;
  setCompletedLessonIds: (ids: string[]) => void;
  addCompletedLessonId: (id: string) => void;
  clearBlockProgress: () => void;
}

const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

let systemThemeListener: ((event: MediaQueryListEvent) => void) | null = null;

function teardownSystemThemeListener() {
  if (!systemThemeListener) return;
  window.matchMedia(SYSTEM_THEME_QUERY).removeEventListener("change", systemThemeListener);
  systemThemeListener = null;
}

function setFocusBodyClass(value: boolean) {
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.toggle("focus-shell-active", value);
  }
}

function syncDocumentTheme(theme: ThemeMode) {
  const resolved =
    theme === "system"
      ? window.matchMedia(SYSTEM_THEME_QUERY).matches
        ? "dark"
        : "light"
      : theme;
  document.documentElement.dataset.theme = resolved === "light" ? "light" : "dark";
}

function applyTheme(theme: ThemeMode) {
  syncDocumentTheme(theme);
  if (theme === "system") {
    if (!systemThemeListener) {
      systemThemeListener = () => {
        if (usePreferences.getState().theme === "system") {
          syncDocumentTheme("system");
        }
      };
      window.matchMedia(SYSTEM_THEME_QUERY).addEventListener("change", systemThemeListener);
    }
  } else {
    teardownSystemThemeListener();
  }
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      focusMode: false,
      uiMode: "simple",
      learnv3: false,
      stemFocus: null,
      onboardingCompleted: false,
      enrolledTrackId: null,
      placementGoal: null,
      satTestDate: null,
      accountabilityLevel: "standard",
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      toggleFocusMode: () => {
        const next = !get().focusMode;
        setFocusBodyClass(next);
        set({ focusMode: next });
      },
      setFocusMode: (value) => {
        setFocusBodyClass(value);
        set({ focusMode: value });
      },
      completeOnboarding: () => set({ onboardingCompleted: true }),
      completeOnboardingWithPlacement: (goal) =>
        set({
          onboardingCompleted: true,
          placementGoal: goal,
          enrolledTrackId: trackIdForPlacement(goal),
        }),
      setPlacementGoal: (goal) =>
        set({
          placementGoal: goal,
          enrolledTrackId: trackIdForPlacement(goal),
        }),
      setEnrolledTrack: (id) => set({ enrolledTrackId: id }),
      setSatTestDate: (date) => set({ satTestDate: date && date.trim() ? date : null }),
      setAccountabilityLevel: (level) => set({ accountabilityLevel: level }),
      setUiMode: (mode) => set({ uiMode: mode }),
      setLearnv3: (value) => set({ learnv3: value }),
      setStemFocus: (focus) => set({ stemFocus: focus }),
      currentPureLessonId: null,
      completedLessonIds: [],
      setCurrentPureLessonId: (id) => set({ currentPureLessonId: id }),
      setCompletedLessonIds: (ids) => set({ completedLessonIds: ids }),
      addCompletedLessonId: (id) => set((s) => ({
        completedLessonIds: s.completedLessonIds.includes(id) ? s.completedLessonIds : [...s.completedLessonIds, id]
      })),
      clearBlockProgress: () => set({ currentPureLessonId: null, completedLessonIds: [] }),
    }),
    {
      name: "learnv2_preferences",
      version: 2,
      storage: createJSONStorage(() => createSafeStorage()),
      migrate: (persisted) => {
        const state = persisted as Partial<PreferencesState>;
        if (!state.uiMode) {
          state.uiMode = state.onboardingCompleted ? "full" : "simple";
        }
        if (state.learnv3 === undefined) state.learnv3 = false;
        return state as PreferencesState;
      },
      partialize: (s) => ({
        theme: s.theme,
        focusMode: s.focusMode,
        uiMode: s.uiMode,
        learnv3: s.learnv3,
        stemFocus: s.stemFocus,
        onboardingCompleted: s.onboardingCompleted,
        enrolledTrackId: s.enrolledTrackId,
        placementGoal: s.placementGoal,
        satTestDate: s.satTestDate,
        accountabilityLevel: s.accountabilityLevel,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        applyTheme(state.theme);
        if (typeof document !== "undefined") {
          document.body.classList.toggle("focus-shell-active", state.focusMode);
        }
      },
    },
  ),
);

export function initTheme() {
  applyTheme(usePreferences.getState().theme);
}
