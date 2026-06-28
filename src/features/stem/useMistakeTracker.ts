import { useState, useCallback, useRef } from "react";

// Ported from the Vite app (v1.0.0-vite) unchanged — an in-memory, per-session
// record of the granular mistakes the learner makes inside a lesson. It powers
// the inline coaching notes, the struggle intervention, and the Debrief's
// "focus area". Nothing here persists; the session's misses are surfaced to the
// completion payload for DB review scheduling.

export type MistakeType =
  | "conceptual"
  | "calculation"
  | "attention"
  | "time-management"
  | "misunderstanding";

export interface Mistake {
  id: string;
  sectionId: string;
  sectionType: string;
  questionId: string;
  type: MistakeType;
  timestamp: number;
  userAnswer: string;
  correctAnswer: string;
  context: string;
  attempts: number;
  resolved: boolean;
}

interface MistakePattern {
  type: MistakeType;
  count: number;
  frequency: number;
  sections: string[];
  recent: boolean;
}

export function useMistakeTracker() {
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [patterns, setPatterns] = useState<Record<MistakeType, MistakePattern>>({
    conceptual: { type: "conceptual", count: 0, frequency: 0, sections: [], recent: false },
    calculation: { type: "calculation", count: 0, frequency: 0, sections: [], recent: false },
    attention: { type: "attention", count: 0, frequency: 0, sections: [], recent: false },
    "time-management": { type: "time-management", count: 0, frequency: 0, sections: [], recent: false },
    misunderstanding: { type: "misunderstanding", count: 0, frequency: 0, sections: [], recent: false },
  });

  const mistakeIdRef = useRef(0);

  const recordMistake = useCallback(
    ({
      sectionId,
      sectionType,
      questionId,
      type,
      userAnswer,
      correctAnswer,
      context,
      attempts = 1,
    }: Omit<Mistake, "id" | "timestamp" | "resolved">) => {
      const newMistake: Mistake = {
        id: `mistake-${++mistakeIdRef.current}`,
        sectionId,
        sectionType,
        questionId,
        type,
        userAnswer,
        correctAnswer,
        context,
        attempts,
        timestamp: Date.now(),
        resolved: false,
      };

      setMistakes((prev) => [...prev, newMistake]);

      setPatterns((prev) => {
        const updated = { ...prev };
        const current = updated[type];
        updated[type] = {
          ...current,
          count: current.count + 1,
          frequency: current.count + 1,
          sections: [...current.sections, sectionId],
          recent: true,
        };
        return updated;
      });

      return newMistake;
    },
    [],
  );

  const resolveMistake = useCallback((mistakeId: string) => {
    setMistakes((prev) => prev.map((m) => (m.id === mistakeId ? { ...m, resolved: true } : m)));
  }, []);

  const getMistakesForSection = useCallback(
    (sectionId: string) => mistakes.filter((m) => m.sectionId === sectionId),
    [mistakes],
  );

  const getMistakesByType = useCallback(
    (type: MistakeType) => mistakes.filter((m) => m.type === type),
    [mistakes],
  );

  const getMostCommonMistakeType = useCallback(() => {
    let maxCount = 0;
    let mostCommon: MistakeType = "conceptual";

    (Object.keys(patterns) as MistakeType[]).forEach((type) => {
      if (patterns[type].count > maxCount) {
        maxCount = patterns[type].count;
        mostCommon = type;
      }
    });

    return { type: mostCommon, count: maxCount };
  }, [patterns]);

  return {
    mistakes,
    patterns,
    recordMistake,
    resolveMistake,
    getMistakesForSection,
    getMistakesByType,
    getMostCommonMistakeType,
  };
}
