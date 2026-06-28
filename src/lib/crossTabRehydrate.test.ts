import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { notifyAdmissionsUpdated, notifyDataUpdated, notifySatDataUpdated } = vi.hoisted(() => ({
  notifyAdmissionsUpdated: vi.fn(),
  notifyDataUpdated: vi.fn(),
  notifySatDataUpdated: vi.fn(),
}));

vi.mock("@/lib/admissionsSync", () => ({
  notifyAdmissionsUpdated,
}));

vi.mock("@/lib/dataSync", () => ({
  notifyDataUpdated,
}));

vi.mock("@/lib/satSync", () => ({
  notifySatDataUpdated,
}));

import { ACTIVITY_UPDATED_EVENT } from "@/lib/studyActivity";
import { STUDY_INTENT_UPDATED_EVENT } from "@/lib/studyIntent";
import { notifyCrossTabDomainRefresh } from "@/lib/crossTabRehydrate";

describe("notifyCrossTabDomainRefresh", () => {
  beforeEach(() => {
    notifyAdmissionsUpdated.mockClear();
    notifyDataUpdated.mockClear();
    notifySatDataUpdated.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("notifies data sync for note session writes", () => {
    notifyCrossTabDomainRefresh(["learnapp_note_sessions_v2"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("notifies data sync for quiz progress writes", () => {
    notifyCrossTabDomainRefresh(["learnapp_quiz_progress_v1_node-a"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("notifies data sync for achievements writes", () => {
    notifyCrossTabDomainRefresh(["learnv2_achievements_v1"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("notifies data sync for progress writes", () => {
    notifyCrossTabDomainRefresh(["learnv2_progress"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
    expect(notifySatDataUpdated).not.toHaveBeenCalled();
    expect(notifyAdmissionsUpdated).not.toHaveBeenCalled();
  });

  it("notifies data sync for preferences writes", () => {
    notifyCrossTabDomainRefresh(["learnv2_preferences"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
    expect(notifySatDataUpdated).not.toHaveBeenCalled();
    expect(notifyAdmissionsUpdated).not.toHaveBeenCalled();
  });

  it("notifies data sync for bookmarks writes", () => {
    notifyCrossTabDomainRefresh(["learnv2_bookmarks"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
    expect(notifySatDataUpdated).not.toHaveBeenCalled();
    expect(notifyAdmissionsUpdated).not.toHaveBeenCalled();
  });

  it("dispatches activity events for activity key writes", () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", { dispatchEvent });

    notifyCrossTabDomainRefresh(["learnv2_activity_v1"]);

    const types = dispatchEvent.mock.calls.map((call) => (call[0] as Event).type);
    expect(types).toContain(ACTIVITY_UPDATED_EVENT);
    expect(types).toContain(STUDY_INTENT_UPDATED_EVENT);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
    expect(notifySatDataUpdated).not.toHaveBeenCalled();
    expect(notifyAdmissionsUpdated).not.toHaveBeenCalled();
  });

  it("dispatches activity events for study intent writes", () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", { dispatchEvent });

    notifyCrossTabDomainRefresh(["learnv2_study_intent_v1"]);

    const types = dispatchEvent.mock.calls.map((call) => (call[0] as Event).type);
    expect(types).toContain(ACTIVITY_UPDATED_EVENT);
    expect(types).toContain(STUDY_INTENT_UPDATED_EVENT);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("notifies data sync for quiz progress writes", () => {
    notifyCrossTabDomainRefresh(["learnapp_quiz_progress_v1_m1"]);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
    expect(notifySatDataUpdated).not.toHaveBeenCalled();
    expect(notifyAdmissionsUpdated).not.toHaveBeenCalled();
  });

  it("routes SAT keys to sat sync", () => {
    notifyCrossTabDomainRefresh(["learnv2_sat_mistakes_v1"]);
    expect(notifySatDataUpdated).toHaveBeenCalledTimes(1);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("routes college keys to admissions sync", () => {
    notifyCrossTabDomainRefresh(["learnv2_colleges_v1"]);
    expect(notifyAdmissionsUpdated).toHaveBeenCalledTimes(1);
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("no-ops on empty key list", () => {
    notifyCrossTabDomainRefresh([]);
    expect(notifyDataUpdated).not.toHaveBeenCalled();
  });
});
