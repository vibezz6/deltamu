import { TeachVisual } from "@/features/stem/TeachVisual";
import type { TeachVisualSpec } from "@/features/stem/sampleLessons";

/** Centers an existing stem figure inside a DeltaMu lesson or breakdown. */
export function LessonDiagram({ diagram }: { diagram: TeachVisualSpec }) {
  return (
    <div className="mt-3 flex w-full min-w-0 max-w-full justify-center [&>svg]:max-w-full [&>svg]:min-w-0">
      <TeachVisual visual={diagram} />
    </div>
  );
}
