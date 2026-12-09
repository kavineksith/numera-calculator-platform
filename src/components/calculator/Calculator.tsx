// src/components/calculator/Calculator.tsx
// Main orchestrator: mode tabs + display + the active calculator grid +
// keyboard handler.
//
// INT-05 fix: the offline history queue is drained with awaited, status-checked
// requests — only successful entries are removed. The old fire-and-forget
// drain deleted the queue unconditionally, permanently losing any entry the
// server rejected (400) or throttled (429). The queue now also drains on page
// load while online (not only on the online EVENT).
// INT-01 fix: restore() also restores the memory register.

"use client";

import { useEffect, useRef } from "react";
import { useCalculator, type CalcMode } from "@/context/CalculatorContext";
import { useRecovery } from "@/hooks/useRecovery";
import { CalculatorDisplay } from "./CalculatorDisplay";
import { StandardCalculator } from "./StandardCalculator";
import { ScientificCalculator } from "./ScientificCalculator";
import { AdvancedCalculator } from "./AdvancedCalculator";
import { KeyboardHandler } from "./KeyboardHandler";
import { Calculator as CalcIcon, Sigma, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const MODES: { id: CalcMode; label: string; icon: typeof CalcIcon }[] = [
  { id: "standard", label: "Standard", icon: CalcIcon },
  { id: "scientific", label: "Scientific", icon: Sigma },
  { id: "advanced", label: "Advanced", icon: FlaskConical },
];

// v1.2.0 responsive overhaul: the card width follows the ACTIVE MODE and the
// screen. Standard stays phone-like at every size. Scientific goes wide from
// sm up so its function/digit panels can sit SIDE BY SIDE instead of stacking
// into a very tall column. Advanced widens at lg so its accordion sections
// flow in two columns. (Portrait phones keep today's compact stacked card.)
const MODE_CONTAINER: Record<CalcMode, string> = {
  standard: "max-w-md lg:max-w-lg",
  scientific: "max-w-md sm:max-w-2xl xl:max-w-3xl",
  advanced: "max-w-md sm:max-w-xl lg:max-w-2xl",
};

const HISTORY_QUEUE_KEY = "calc.history.queue";

interface QueuedItem {
  expression: string;
  mode: string;
  angleUnit: string;
}

/** INT-05: drain the offline queue, keeping only entries that should retry. */
async function drainHistoryQueue(): Promise<void> {
  let q: QueuedItem[];
  try {
    q = JSON.parse(localStorage.getItem(HISTORY_QUEUE_KEY) ?? "[]");
    if (!Array.isArray(q) || q.length === 0) return;
  } catch {
    return;
  }
  const remaining: QueuedItem[] = [];
  for (const item of q) {
    if (typeof item?.expression !== "string") continue; // corrupt entry — drop
    try {
      const res = await fetch("/api/history", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(item),
      });
      if (res.ok) continue; // synced
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        continue; // permanent rejection (e.g. invalid expression) — drop
      }
      remaining.push(item); // 429 / 5xx — retry later
    } catch {
      remaining.push(item); // network error — retry later
    }
  }
  try {
    if (remaining.length > 0) {
      localStorage.setItem(HISTORY_QUEUE_KEY, JSON.stringify(remaining));
    } else {
      localStorage.removeItem(HISTORY_QUEUE_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function Calculator() {
  const { state, dispatch } = useCalculator();

  const restore = (payload: {
    expression: string;
    result: string;
    mode: string;
    angleUnit: string;
    memory: Record<string, string> | number;
  }) => {
    dispatch({
      type: "LOAD_EXPRESSION",
      expression: payload.expression,
      result: payload.result,
    });
    if (payload.mode === "scientific" || payload.mode === "advanced" || payload.mode === "standard") {
      dispatch({ type: "SET_MODE", mode: payload.mode });
    }
    if (payload.angleUnit === "deg" || payload.angleUnit === "rad") {
      dispatch({ type: "SET_ANGLE", unit: payload.angleUnit });
    }
    // INT-01 fix: memory is part of the snapshot — restore it (the old code
    // silently dropped it; there was not even a reducer action for it).
    const mem =
      typeof payload.memory === "number"
        ? String(payload.memory)
        : payload.memory?.M ?? "0";
    if (mem && mem !== "0") dispatch({ type: "SET_MEMORY", value: mem });
  };
  useRecovery(restore);

  // INT-05: drain on load (when already online) and on the online event.
  const drained = useRef(false);
  useEffect(() => {
    if (drained.current) return;
    drained.current = true;
    if (typeof navigator !== "undefined" && navigator.onLine) {
      void drainHistoryQueue();
    }
  }, []);

  useEffect(() => {
    const on = () => {
      void drainHistoryQueue();
    };
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, []);

  return (
    <div
      // PERF fix (v1.1.0): dropped backdrop-blur-sm — blur forces a costly
      // offscreen pass on every repaint under software rendering (XFCE).
      // The card sits on a solid page background, so the blur had no visible
      // effect; it was pure cost.
      // v1.2.0: `calc-card` + mode-aware width (see MODE_CONTAINER above).
      className={cn(
        "calc-card w-full mx-auto rounded-3xl border p-4 sm:p-5 shadow-xl",
        // calc-mode-* lets the short-landscape rules in globals.css widen the
        // card and reflow the keypads per mode (see .calc-keypad-standard).
        `calc-mode-${state.mode}`,
        MODE_CONTAINER[state.mode],
      )}
      style={{
        background: "var(--calc-surface)",
        borderColor: "var(--calc-border)",
        fontFamily: "var(--calc-font)",
      }}
    >
      <KeyboardHandler />
      <CalculatorDisplay />

      {/* Mode tabs */}
      <div
        role="tablist"
        aria-label="Calculator mode"
        className="calc-tabs mt-4 grid grid-cols-3 gap-1 rounded-lg p-1"
        style={{ background: "var(--calc-bg)" }}
      >
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = state.mode === m.id;
          return (
            <button
              key={m.id}
              role="tab"
              aria-selected={active}
              aria-label={m.label}
              onClick={() => dispatch({ type: "SET_MODE", mode: m.id })}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium",
                // PERF fix (v1.1.0): transition-all -> transition-colors (no
                // layout/transform work on tab switch).
                "transition-colors duration-75",
                active
                  ? "bg-[var(--calc-accent)] text-[var(--calc-accent-fg)] shadow-sm"
                  : "text-[var(--calc-text)] hover:bg-[var(--calc-btn)]",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active calculator body */}
      <div className="calc-body mt-4">
        {state.mode === "standard" && <StandardCalculator />}
        {state.mode === "scientific" && <ScientificCalculator />}
        {state.mode === "advanced" && <AdvancedCalculator />}
      </div>
    </div>
  );
}
