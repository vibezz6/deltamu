import type { TeachVisualSpec } from "@/features/stem/sampleLessons";
import { NumberLine } from "@/features/stem/NumberLine";
import { FractionBar } from "@/features/stem/FractionBar";
import { PercentGrid } from "@/features/stem/PercentGrid";
import { AreaRect } from "@/features/stem/AreaRect";
import { AngleVisual } from "@/features/stem/AngleVisual";

/**
 * TeachVisual — renders the right inline diagram for a teach beat's `visual`
 * spec. The single place that maps a visual kind to its component, so adding a
 * new kind touches only this file (and the spec union).
 */
export function TeachVisual({ visual }: { visual: TeachVisualSpec }) {
  switch (visual.kind) {
    case "numberline":
      return <NumberLine spec={visual} />;
    case "fractionbar":
      return <FractionBar spec={visual} />;
    case "percentgrid":
      return <PercentGrid spec={visual} />;
    case "rectangle":
      return <AreaRect spec={visual} />;
    case "angle":
      return <AngleVisual spec={visual} />;
    default:
      return null;
  }
}
