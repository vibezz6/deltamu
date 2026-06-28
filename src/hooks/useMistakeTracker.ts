import { useState, useCallback, useRef } from 'react';

export type MistakeType =
  | 'conceptual'
  | 'calculation'
  | 'attention'
  | 'time-management'
  | 'misunderstanding';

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

export const useMistakeTracker = () => {
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [patterns, setPatterns] = useState<Record<MistakeType, MistakePattern>>({
    conceptual: { type: 'conceptual', count: 0, frequency: 0, sections: [], recent: false },
    calculation: { type: 'calculation', count: 0, frequency: 0, sections: [], recent: false },
    attention: { type: 'attention', count: 0, frequency: 0, sections: [], recent: false },
    'time-management': { type: 'time-management', count: 0, frequency: 0, sections: [], recent: false },
    misunderstanding: { type: 'misunderstanding', count: 0, frequency: 0, sections: [], recent: false },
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
    }: Omit<Mistake, 'id' | 'timestamp' | 'resolved'>) => {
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
    []
  );

  const resolveMistake = useCallback((mistakeId: string) => {
    setMistakes((prev) => prev.map((m) => (m.id === mistakeId ? { ...m, resolved: true } : m)));
  }, []);

  const getMistakesForSection = useCallback(
    (sectionId: string) => mistakes.filter((m) => m.sectionId === sectionId),
    [mistakes]
  );

  const getMistakesByType = useCallback(
    (type: MistakeType) => mistakes.filter((m) => m.type === type),
    [mistakes]
  );

  const getMostCommonMistakeType = useCallback(() => {
    let maxCount = 0;
    let mostCommon: MistakeType = 'conceptual';

    (Object.keys(patterns) as MistakeType[]).forEach((type) => {
      if (patterns[type].count > maxCount) {
        maxCount = patterns[type].count;
        mostCommon = type;
      }
    });

    return { type: mostCommon, count: maxCount };
  }, [patterns]);

  const getProgressSinceMistake = useCallback(
    (mistakeId: string) => {
      const mistakeIndex = mistakes.findIndex((m) => m.id === mistakeId);
      if (mistakeIndex === -1) return null;

      const subsequentMistakes = mistakes.slice(mistakeIndex + 1);
      const resolvedCount = subsequentMistakes.filter((m) => m.resolved).length;

      return {
        totalSince: subsequentMistakes.length,
        resolvedCount,
        improvement: resolvedCount / (subsequentMistakes.length || 1),
      };
    },
    [mistakes]
  );

  const getRecommendations = useCallback(() => {
    const recommendations: string[] = [];
    const common = getMostCommonMistakeType();

    if (common.count > 0) {
      if (common.type === 'conceptual') {
        recommendations.push('Review foundational concepts before attempting advanced problems');
      } else if (common.type === 'calculation') {
        recommendations.push('Practice step-by-step calculations with verification');
      } else if (common.type === 'attention') {
        recommendations.push('Take breaks between sections to maintain focus');
      } else if (common.type === 'time-management') {
        recommendations.push('Allocate specific time blocks for each question type');
      } else if (common.type === 'misunderstanding') {
        recommendations.push('Read questions carefully and identify key terms');
      }
    }

    return recommendations;
  }, [getMostCommonMistakeType]);

  return {
    mistakes,
    patterns,
    recordMistake,
    resolveMistake,
    getMistakesForSection,
    getMistakesByType,
    getMostCommonMistakeType,
    getProgressSinceMistake,
    getRecommendations,
  };
};
