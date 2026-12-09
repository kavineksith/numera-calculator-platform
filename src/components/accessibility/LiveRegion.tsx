// src/components/accessibility/LiveRegion.tsx
// Polite live region that announces calculator RESULTS and ERRORS for screen
// readers.
//
// UI-09 fix: this used to announce every keystroke ("Editing: <expr>") on a
// polite channel, on top of two more aria-live regions in LcdDisplay — a
// screen-reader user heard each key up to three times. It now announces only
// results/errors, and only when accessibility.announceResults is enabled.

"use client";

import { useCalculator } from "@/context/CalculatorContext";
import { useSettings } from "@/hooks/useSettings";

export function LiveRegion() {
  const { state } = useCalculator();
  const { settings } = useSettings();

  if (!settings.accessibility.announceResults) return null;

  const message = state.error
    ? `Error: ${state.error}`
    : state.justEvaluated
      ? `Result: ${state.result}`
      : "";
  if (!message) return null;

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </div>
  );
}
