import { notifyCrossTabDomainRefresh } from "@/lib/crossTabRehydrate";
import { notifyDataUpdated } from "@/lib/dataSync";
import { invalidateAchievementsCache } from "@/stores/achievements";
import { invalidateNoteSessionsCache } from "@/stores/noteSessions";
import { useBookmarks } from "@/stores/bookmarks";
import { useFocusSession } from "@/stores/focusSession";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

const LEARN_PREFIX = "learnv2_";
const DEBOUNCE_MS = 120;

let wired = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
const pendingStorageKeys = new Set<string>();
let pendingFocusOnly = false;

function isLearnStorageKey(key: string | null): boolean {
  return Boolean(key && (key.startsWith(LEARN_PREFIX) || key.startsWith("learnapp_")));
}

async function rehydrateZustandStores(): Promise<void> {
  invalidateAchievementsCache();
  invalidateNoteSessionsCache();
  await Promise.all([
    useProgress.persist.rehydrate(),
    usePreferences.persist.rehydrate(),
    useBookmarks.persist.rehydrate(),
    useFocusSession.persist.rehydrate(),
  ]);
}

function scheduleRehydrate(source: "storage" | "focus", key?: string | null): void {
  if (key) pendingStorageKeys.add(key);
  if (source === "focus" && !key) pendingFocusOnly = true;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const keys = [...pendingStorageKeys];
    const focusOnly = pendingFocusOnly && keys.length === 0;
    pendingStorageKeys.clear();
    pendingFocusOnly = false;
    debounceTimer = null;
    void (async () => {
      await rehydrateZustandStores();
      if (keys.length > 0) {
        notifyCrossTabDomainRefresh(keys);
      } else if (focusOnly) {
        notifyDataUpdated();
      }
    })();
  }, DEBOUNCE_MS);
}

/** Dispatch a synthetic storage event so listeners (this tab or tests) can rehydrate. */
export function broadcastStorageChange(key: string, storage: Storage = localStorage): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new StorageEvent("storage", {
      key,
      newValue: storage.getItem(key),
      storageArea: storage,
    }),
  );
}

/** Listen for localStorage writes from other tabs and refresh in-memory stores. */
export function initCrossTabSync(): void {
  if (typeof window === "undefined" || wired) return;
  wired = true;

  window.addEventListener("storage", (event) => {
    if (!isLearnStorageKey(event.key)) return;
    scheduleRehydrate("storage", event.key);
  });

  // Light sync on focus: refresh zustand only — domain events come from storage events.
  window.addEventListener("focus", () => {
    scheduleRehydrate("focus");
  });
}

/** @internal Reset module state between unit tests. */
export function _resetCrossTabSyncForTests(): void {
  wired = false;
  pendingStorageKeys.clear();
  pendingFocusOnly = false;
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}
