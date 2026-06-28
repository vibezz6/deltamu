import { ACTIVITY_UPDATED_EVENT } from "@/lib/studyActivity";
import { ADMISSIONS_UPDATED_EVENT } from "@/lib/admissionsSync";
import { SAT_MISTAKE_LOG_UPDATED_EVENT } from "@/lib/satMistakeLog";
import { SAT_DATA_UPDATED_EVENT } from "@/lib/satSync";

/** Fired when any local study-related store changes (activity, admissions, notes, progress). */
export const DATA_UPDATED_EVENT = "learnv2-data-updated";

let wired = false;

let dataUpdatedCoalesce = false;

export function notifyDataUpdated(): void {
  if (typeof window === "undefined") return;
  if (dataUpdatedCoalesce) return;
  dataUpdatedCoalesce = true;
  queueMicrotask(() => {
    dataUpdatedCoalesce = false;
    window.dispatchEvent(new Event(DATA_UPDATED_EVENT));
  });
}

export function subscribeDataUpdated(handler: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = () => handler();
  window.addEventListener(DATA_UPDATED_EVENT, listener);
  return () => window.removeEventListener(DATA_UPDATED_EVENT, listener);
}

/** Bridge domain-specific events into one subscription for dashboard widgets. */
export function wireDataSyncEvents(): void {
  if (typeof window === "undefined" || wired) return;
  wired = true;
  window.addEventListener(ACTIVITY_UPDATED_EVENT, () => notifyDataUpdated());
  window.addEventListener(ADMISSIONS_UPDATED_EVENT, () => notifyDataUpdated());
  window.addEventListener(SAT_MISTAKE_LOG_UPDATED_EVENT, () => notifyDataUpdated());
  window.addEventListener(SAT_DATA_UPDATED_EVENT, () => notifyDataUpdated());
}
