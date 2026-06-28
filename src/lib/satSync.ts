/** Fired when SAT-related localStorage changes (same or other tab). */
export const SAT_DATA_UPDATED_EVENT = "learnv2-sat-data-updated";

export function notifySatDataUpdated(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SAT_DATA_UPDATED_EVENT));
}
