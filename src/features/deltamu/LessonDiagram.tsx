import { TeachVisual } from "@/features/stem/TeachVisual";
import type { TeachVisualSpec } from "@/features/stem/sampleLessons";

/** Centers an existing stem figure inside a DeltaMu lesson or breakdown. */
export function LessonDiagram({ diagram }: { diagram: TeachVisualSpec }) {
  return (
    <div className="mt-3 flex w-full min-w-0 max-w-full justify-center">
      <div className="flex w-full min-w-0 max-w-[360px] justify-center [&>svg]:h-auto [&>svg]:min-w-0">
        <TeachVisual visual={diagram} />
      </div>
    </div>
  );
}
