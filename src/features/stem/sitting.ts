import type {
  PracticeItem,
  PureLesson,
  QuizItem,
  TeachVisualSpec,
  WorkedExample,
} from "@/features/stem/sampleLessons";

export function mathSitting(spec: {
  id: string;
  slug: string;
  title: string;
  hook: string;
  formula: string;
  body: string;
  example: { problem: string; result: string };
  visual: TeachVisualSpec;
  worked: WorkedExample;
  tryIt: Extract<PracticeItem, { prompt: string }>;
  quiz: QuizItem;
  pitfalls?: string[];
}): PureLesson {
  return {
    id: spec.id,
    slug: spec.slug,
    focus: "math",
    title: spec.title,
    hook: spec.hook,
    concept: spec.formula,
    teach: [
      {
        title: spec.title,
        body: spec.body.startsWith("Write:") ? spec.body : `Write: ${spec.formula}. ${spec.body}`,
        example: spec.example,
        takeaway: spec.formula,
        visual: spec.visual,
      },
    ],
    workedExamples: [spec.worked],
    tryIt: [spec.tryIt],
    practice: [],
    pitfalls: spec.pitfalls ?? [],
    reflectPrompt: `Write ${spec.formula} on paper. Plug in one number from your life.`,
    quiz: [spec.quiz],
  };
}
