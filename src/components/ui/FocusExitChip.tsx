import { Button } from "./Button";
import { KeyHint } from "./KeyHint";
import { usePreferences } from "@/stores/preferences";

/** Shown at page top when focus mode hides app chrome — restores sidebar/top bar. */
export function FocusExitChip() {
  const focusMode = usePreferences((s) => s.focusMode);
  const toggleFocusMode = usePreferences((s) => s.toggleFocusMode);

  if (!focusMode) return null;

  return (
    <div className="flex justify-end">
      <Button variant="ghost" size="sm" onClick={toggleFocusMode}>
        Exit focus
        <KeyHint size="sm">F</KeyHint>
      </Button>
    </div>
  );
}
