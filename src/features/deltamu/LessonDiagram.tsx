import { TeachVisual } from "@/features/stem/TeachVisual";
import type { TeachVisualSpec } from "@/features/stem/sampleLessons";

/** Centers an existing stem figure inside a DeltaMu lesson or breakdown. */
export function LessonDiagram({ diagram }: { diagram: TeachVisualSpec }) {
  return (
    <div className="mt-3 flex justify-center">
      <TeachVisual visual={diagram} />
    </div>
  );
}
