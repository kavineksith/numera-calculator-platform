// src/components/calculator/CalculatorButton.tsx
// Raised physical-button component with press animation, hover lift, focus
// ring, and touch feedback. Variants map to the theme's button colours.

"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "number"
  | "operator"
  | "function"
  | "memory"
  | "destructive"
  | "utility";

// PERF fix (v1.1.0): the old variants used `hover:brightness-*` filters.
// CSS filters force a slow offscreen raster pass on software rendering (XFCE
// boxes without GPU compositing) and made every repaint expensive. Hover now
// uses only box-shadow; press feedback is instant via opacity.
const VARIANT_STYLES: Record<ButtonVariant, string> = {
  number:
    "text-[var(--calc-text)] bg-[var(--calc-btn)]",
  operator:
    "text-[var(--calc-btn-operator-fg)] bg-[var(--calc-btn-operator)] font-semibold",
  function:
    "text-[var(--calc-text)] bg-[var(--calc-btn-function)]",
  memory:
    "text-[var(--calc-btn-memory-fg)] bg-[var(--calc-btn-memory)]",
  destructive:
    "text-[var(--calc-btn-destructive-fg)] bg-[var(--calc-btn-destructive)]",
  utility:
    "text-[var(--calc-text)] bg-transparent border border-[var(--calc-border)] hover:bg-[var(--calc-btn)]",
};

export interface CalculatorButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  ariaLabel?: string;
  wide?: boolean;
}

export const CalculatorButton = forwardRef<
  HTMLButtonElement,
  CalculatorButtonProps
>(function CalculatorButton(
  { variant = "number", ariaLabel, wide, className, children, onClick, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        borderRadius: "var(--calc-radius)",
      }}
      className={cn(
        "relative flex items-center justify-center text-center font-medium select-none",
        // v1.2.0: min-height moved from an inline style to a class so the
        // short-viewport (landscape phone) compaction rules in globals.css
        // can override it — inline styles beat any stylesheet rule. 44px
        // keeps the WCAG 2.5.5 touch-target size; landscape shrinks to 40px
        // only when the viewport is short, still above the 24px minimum.
        "min-h-11",
        // v1.2.0: touch-manipulation removes the 300ms double-tap-zoom delay
        // on mobile browsers — noticeably snappier keypads on touch devices.
        "touch-manipulation",
        // PERF fix (v1.1.0): was `transition-all duration-100` with
        // hover:-translate-y-0.5 / active:scale-95 (transform+filter work on
        // every press — the source of the "mushy delayed" feel on software
        // rendering). Now: cheap property list, 75ms, press feedback via
        // opacity (compositor-only), no transforms.
        "transition-[background-color,border-color,color,opacity,box-shadow] duration-75 ease-out",
        "shadow-sm hover:shadow-md",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)] focus-visible:ring-offset-1",
        "active:opacity-90",
        "motion-reduce:transition-none",
        VARIANT_STYLES[variant],
        wide ? "col-span-2" : "",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
