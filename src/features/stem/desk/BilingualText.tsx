import { cn } from "@/lib/cn";
import { splitBilingual } from "./bilingual";

interface Props {
  text: string;
  className?: string;
  enClassName?: string;
  esClassName?: string;
  testId?: string;
}

/** English on top, Spanish below — never one mashed paragraph. */
export function BilingualText({
  text,
  className,
  enClassName,
  esClassName,
  testId,
}: Props) {
  const { en, es } = splitBilingual(text);
  return (
    <div className={cn("bi", className)} data-testid={testId}>
      <p className={cn("bi-en", enClassName)} lang="en">
        {en}
      </p>
      {es ? (
        <p className={cn("bi-es", esClassName)} lang="es">
          {es}
        </p>
      ) : null}
    </div>
  );
}
