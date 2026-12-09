// src/components/display/LcdDisplay.tsx
// Two-line calculator display with REAL calculator semantics (v1.2.0):
//
//   while typing : main line (large) = the expression as entered — what a
//                 physical calculator shows while you key it in; top line
//                 (small, dim) = live evaluated preview, without any "="
//                 clutter.
//   after "="   : top line = "expression =" (the finished calculation),
//                 main line = the result.
//   error       : top line = the message, main line = "Error".
//
// The old behavior showed the STALE previous result on the main line while
// typing and put "= preview" on the small line — nothing on the display ever
// showed the entry itself.
//
// Long entries shrink their font first, then scroll horizontally with the
// tail kept visible (physical calculators always show the end of the entry).
//
// UI-09 fix: the two aria-live regions were removed from this component —
// LiveRegion (Providers) is the single polite announcement channel.
// INT-02 fix: display settings are consumed — showExpressionLine toggles the
// secondary line, appearance switches the display style, largeText (via the
// data-large-text attribute) enlarges the result.

"use client";

import { useEffect, useRef } from "react";
import { useCalculator } from "@/context/CalculatorContext";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";

/** Prettify raw engine tokens for display: * -> ×, / -> ÷ (real calculator
 * glyphs). + and - are left alone so exponents like 1e-5 stay readable. */
function prettyExpr(s: string): string {
  return s.replace(/\*/g, "\u00d7").replace(/\//g, "\u00f7");
}

export function LcdDisplay() {
  const { state, preview } = useCalculator();
  const { settings } = useSettings();
  const hasMemory = state.memory !== "0";
  const showError = !!state.error;
  const showExpressionLine = settings.display.showExpressionLine;
  const mainRef = useRef<HTMLDivElement>(null);

  // INT-02: display.appearance / accessibility.largeText drive attributes
  // consumed by themes.css.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-display-appearance", settings.display.appearance);
  }, [settings.display.appearance]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-large-text", String(settings.accessibility.largeText));
  }, [settings.accessibility.largeText]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-reduce-motion", String(settings.accessibility.reducedMotion));
  }, [settings.accessibility.reducedMotion]);

  // --- v1.2.0 real-calculator display model -------------------------------
  const typing = !state.justEvaluated && state.expression.length > 0;

  // Secondary (small) line: error message | finished "expr =" | live preview.
  // The live preview is suppressed for plain entries ("5" needs no "= 5").
  const secondary = showError
    ? state.error
    : state.justEvaluated
      ? `${prettyExpr(state.expression)} =`
      : typing && preview && !preview.error && preview.value !== state.expression
        ? preview.value
        : "";

  // Main (large) line: the entry while typing, the result after "=".
  const primary = showError
    ? "Error"
    : typing
      ? prettyExpr(state.expression)
      : state.result;

  // Auto-shrink the main line for long entries instead of overflowing.
  const len = primary.length;
  const sizeClass =
    len <= 9
      ? "text-3xl sm:text-4xl md:text-5xl"
      : len <= 14
        ? "text-2xl sm:text-3xl md:text-4xl"
        : len <= 22
          ? "text-xl sm:text-2xl md:text-3xl"
          : "text-lg sm:text-xl md:text-2xl";

  // Keep the tail of a long entry visible while typing (calculator-typical).
  useEffect(() => {
    const el = mainRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [primary]);

  return (
    <div
      role="region"
      aria-label="Calculator display"
      className="calc-display relative w-full rounded-2xl p-4 sm:p-5 select-none overflow-hidden border"
      style={{
        background: "var(--calc-display-bg)",
        color: "var(--calc-display-fg)",
        borderColor: "var(--calc-border)",
        fontFamily: "var(--calc-display-font)",
      }}
    >
      {/* Status row */}
      <div className="calc-status-row flex items-center justify-between text-[10px] sm:text-xs font-mono opacity-80 mb-1">
        <div className="flex gap-2">
          {hasMemory && (
            <span className="font-bold" aria-label="Memory in use">M</span>
          )}
        </div>
        <div className="flex gap-2 uppercase tracking-wider">
          <span>{state.angleUnit}</span>
          <span>{state.mode === "scientific" ? "SCI" : state.mode === "advanced" ? "ADV" : "STD"}</span>
          {showError && <span className="text-rose-400 font-bold">ERR</span>}
        </div>
      </div>

      {/* Secondary line (INT-02: hideable via display.showExpressionLine).
          While typing it is the dim live preview; after "=" it is the
          finished "expression =" line. Height is fixed so the layout never
          jumps. */}
      {showExpressionLine && (
        <div className="calc-secondary-line h-5 sm:h-6 text-right text-xs sm:text-sm font-mono opacity-70 truncate">
          {secondary || "\u00a0"}
        </div>
      )}

      {/* Main line (UI-09: no aria-live — LiveRegion announces results).
          v1.2.0: shows the ENTRY while typing (real calculator behavior),
          the result after "=". Scrolls horizontally (tail visible) instead
          of wrapping mid-number. */}
      <div
        ref={mainRef}
        className={cn(
          "calc-result-line calc-main-line text-right font-mono font-semibold leading-tight tabular-nums",
          "overflow-x-auto overflow-y-hidden whitespace-nowrap",
          showError && "text-rose-400",
          sizeClass,
        )}
      >
        {primary}
      </div>
    </div>
  );
}
