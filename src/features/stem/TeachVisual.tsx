import type { TeachVisualSpec } from "@/features/stem/sampleLessons";
import { NumberLine } from "@/features/stem/NumberLine";
import { FractionBar } from "@/features/stem/FractionBar";
import { PercentGrid } from "@/features/stem/PercentGrid";
import { AreaRect } from "@/features/stem/AreaRect";
import { AngleVisual } from "@/features/stem/AngleVisual";
import { CircleVisual } from "@/features/stem/CircleVisual";
import { CoordinateVisual } from "@/features/stem/CoordinateVisual";
import {
  PrismVisual,
  RightTriangleVisual,
  SimilarTrianglesVisual,
  TransversalVisual,
} from "@/features/stem/GeometryFigures";
import { TriangleFigure } from "@/features/stem/TriangleFigure";
import { CylinderFigure } from "@/features/stem/CylinderFigure";
import { StackDollars } from "@/features/stem/StackDollars";
import { RBar } from "@/features/stem/RBar";
import {
  IntegralAreaVisual,
  ParabolaVisual,
  UnitCircleVisual,
  VectorVisual,
} from "@/features/stem/UpperMathFigures";
import {
  FoundationalFractionBar,
  FoundationalNumberLine,
  TapeDiagram,
} from "@/features/stem/FoundationalFigures";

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
    case "number-line":
      return <FoundationalNumberLine spec={visual} />;
    case "fraction-bar":
      return <FoundationalFractionBar spec={visual} />;
    case "tape-diagram":
      return <TapeDiagram spec={visual} />;
    case "percentgrid":
      return <PercentGrid spec={visual} />;
    case "rectangle":
      return <AreaRect spec={visual} />;
    case "angle":
      return <AngleVisual spec={visual} />;
    case "circle":
      return <CircleVisual spec={visual} />;
    case "coordinate":
      return <CoordinateVisual spec={visual} />;
    case "transversal":
      return <TransversalVisual spec={visual} />;
    case "similar":
      return <SimilarTrianglesVisual spec={visual} />;
    case "prism":
      return <PrismVisual spec={visual} />;
    case "cylinder":
      return <CylinderFigure spec={visual} />;
    case "right-triangle":
      return <RightTriangleVisual spec={visual} />;
    case "triangle":
      return <TriangleFigure spec={visual} />;
    case "stackdollars":
      return <StackDollars spec={visual} />;
    case "rbar":
      return <RBar spec={visual} />;
    case "unit-circle":
      return <UnitCircleVisual spec={visual} />;
    case "parabola":
      return <ParabolaVisual spec={visual} />;
    case "vector":
      return <VectorVisual spec={visual} />;
    case "integral-area":
      return <IntegralAreaVisual spec={visual} />;
    default:
      return null;
  }
}
