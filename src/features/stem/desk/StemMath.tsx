"use client";

import katex from "katex";
import { splitMath } from "@/features/stem/desk/mathText";

export function MathText({
  text,
  className,
  clip = true,
}: {
  text: string;
  className?: string;
  /** Display math in the map inspector must not crop ascenders. */
  clip?: boolean;
}) {
  const parts = splitMath(text);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (part.kind === "text") return <span key={i}>{part.value}</span>;
        try {
          const html = katex.renderToString(part.latex, {
            throwOnError: false,
            displayMode: part.display,
            trust: false,
            maxSize: 20,
            maxExpand: 200,
          });
          return (
            <span
              key={i}
              className={
                part.display
                  ? clip
                    ? "block my-2 max-w-full overflow-x-auto overflow-y-hidden"
                    : "block max-w-full overflow-visible py-1 [&_.katex-display]:my-0 [&_.katex-display]:overflow-visible"
                  : "inline"
              }
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return <span key={i}>{part.display ? `$$${part.latex}$$` : `$${part.latex}$`}</span>;
        }
      })}
    </span>
  );
}
