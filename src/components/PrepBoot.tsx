"use client";

import { useEffect } from "react";
import { migrate } from "@/features/prep/store";

/** Heal corrupt local Prep keys once per load. Valid data is never touched. */
export function PrepBoot() {
  useEffect(() => {
    try {
      migrate(window.localStorage);
    } catch {
      /* private mode */
    }
  }, []);
  return null;
}
