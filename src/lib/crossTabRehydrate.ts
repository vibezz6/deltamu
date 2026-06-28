import { notifyAdmissionsUpdated } from "@/lib/admissionsSync";
import { notifyDataUpdated } from "@/lib/dataSync";
import { QUIZ_PROGRESS_PREFIX } from "@/lib/storageRegistry";
import { notifySatDataUpdated } from "@/lib/satSync";
import { ACTIVITY_UPDATED_EVENT } from "@/lib/studyActivity";
import { STUDY_INTENT_UPDATED_EVENT } from "@/lib/studyIntent";

function keyTouchesSat(key: string): boolean {
  return key.includes("sat") || key.startsWith("learnv2_sat");
}

function keyTouchesCollege(key: string): boolean {
  return (
    key.includes("college") ||
    key.includes("essay") ||
    key.includes("admission") ||
    key === "learnv2_nudge_snooze_v1"
  );
}

function keyTouchesActivity(key: string): boolean {
  return key.includes("activity") || key.includes("study_intent");
}

function keyTouchesQuizProgress(key: string): boolean {
  return key.startsWith(QUIZ_PROGRESS_PREFIX);
}

function keyTouchesCoreData(key: string): boolean {
  return (
    key === "learnv2_progress" ||
    key === "learnv2_preferences" ||
    key === "learnv2_bookmarks" ||
    key === "learnv2_achievements_v1" ||
    key === "learnapp_note_sessions_v2"
  );
}

/** Broadcast domain refresh signals after cross-tab storage writes (key-scoped). */
export function notifyCrossTabDomainRefresh(changedKeys: string[]): void {
  if (changedKeys.length === 0) return;

  const sat = changedKeys.some(keyTouchesSat);
  const college = changedKeys.some(keyTouchesCollege);
  const activity = changedKeys.some(keyTouchesActivity);
  const core =
    changedKeys.some(keyTouchesCoreData) || changedKeys.some(keyTouchesQuizProgress);

  if (college) notifyAdmissionsUpdated();
  if (sat) notifySatDataUpdated();
  if (activity) {
    window.dispatchEvent(new Event(ACTIVITY_UPDATED_EVENT));
    window.dispatchEvent(new Event(STUDY_INTENT_UPDATED_EVENT));
  }
  if (core || sat || college || activity) notifyDataUpdated();
}
