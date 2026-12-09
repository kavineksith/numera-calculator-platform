// src/context/CalculatorContext.tsx
// Central calculator state. Provides the reducer-backed state machine plus
// side-effects (history persistence + recovery snapshots) to all consumers.
//
// INT-02 fix: the context now CONSUMES the persisted settings — angle unit,
// default mode, display formatting (precision / sci-notation / thousands
// separators), repeat-equals, implicit multiplication, rounding mode, history
// saving, and the recovery snapshot payload all follow the user's settings.
// Previously none of the stored settings affected the calculator.
//
// ENG-14 fix: repeat-equals now finds the last top-level operator using the
// engine's own tokenizer (the char-scanner treated the "-" inside "1e-5" as a
// binary minus, so "=" twice computed result−5).
// ENG-15 fix: ± unwraps "-(...)" only when the parens are balanced.
// ENG-17 fix: the memory register is stored as a string and computed with
// Decimal — no float64 round-trip.
// ENG-18 fix: "%" in Standard mode applies percentage semantics.

"use client";

import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { tryEvaluate, formatDecimal, tokenize, Decimal, type AngleUnit } from "@/engine";
import { useSettings } from "@/hooks/useSettings";
import { useConsent } from "@/hooks/useConsent";
import { applyBehaviorSettings } from "@/engine/precision/decimal-config";

export type CalcMode = "standard" | "scientific" | "advanced";

export interface CalcState {
  expression: string;
  result: string;
  mode: CalcMode;
  angleUnit: AngleUnit;
  /**
   * Settings-derived engine options (formatting + behavior). Kept INSIDE the
   * reducer state so the reducer stays pure (no ref reads during render).
   * `angleUnit` is co-owned by SET_ANGLE; the rest arrive via
   * SYNC_ENGINE_OPTS when the persisted settings change.
   */
  engineOpts: EngineOptions;
  /** ENG-17: memory kept as an exact decimal string ("0" when empty). */
  memory: string;
  error: string | null;
  justEvaluated: boolean;
  lastOp: string | null;
  lastOperand: string | null;
}

export type CalcAction =
  | { type: "INPUT"; token: string }
  | { type: "CLEAR_ALL" }
  | { type: "CLEAR_ENTRY" }
  | { type: "BACKSPACE" }
  | { type: "EVALUATE" }
  | { type: "SET_MODE"; mode: CalcMode }
  | { type: "SET_ANGLE"; unit: AngleUnit }
  | { type: "SYNC_ENGINE_OPTS"; opts: Omit<EngineOptions, "angleUnit"> }
  | { type: "MEMORY_OP"; op: "MC" | "MR" | "M+" | "M-" | "MS" }
  | { type: "APPLY_FUNCTION"; name: string; wrap?: boolean }
  | { type: "LOAD_EXPRESSION"; expression: string; result?: string }
  | { type: "TOGGLE_SIGN" }
  | { type: "SET_MEMORY"; value: string }
  | { type: "SET_RESULT"; result: string }
  | { type: "CLEAR_ERROR" };

const INITIAL: CalcState = {
  expression: "",
  result: "0",
  mode: "standard",
  angleUnit: "rad",
  engineOpts: {
    angleUnit: "rad",
    implicitMultiplication: true,
    repeatedEquals: true,
    displayPrecision: 12,
    sciNotation: "auto",
    thousandsSeparator: false,
  },
  memory: "0",
  error: null,
  justEvaluated: false,
  lastOp: null,
  lastOperand: null,
};

const OPERATORS = ["+", "-", "*", "/", "%", "^"];

function isOperatorToken(t: string): boolean {
  return OPERATORS.includes(t);
}

function isDigitToken(t: string): boolean {
  return /^[0-9.]$/.test(t);
}

/** ENG-18: Windows-calculator percentage for Standard mode.
 * Replaces the trailing number X:
 *   - after "+" or "-": the percent OF the left operand (200+10% -> 200+20)
 *   - after "*", "/" or no operator: X/100 (50% -> 0.5, 200*10% -> 200*0.1) */
function applyPercent(expr: string): string {
  const m = expr.match(/(\d+\.?\d*(?:[eE][+-]?\d+)?)$/);
  if (!m) return expr + "%"; // no trailing number — let the engine decide
  const numberText = m[1]!;
  const before = expr.slice(0, expr.length - numberText.length);
  const opMatch = before.match(/[+\-*/]\s*$/);
  try {
    const x = new Decimal(numberText);
    if (opMatch) {
      const op = opMatch[0]!.trim();
      if (op === "+" || op === "-") {
        // left operand = everything before the operator
        const left = before.slice(0, before.length - opMatch[0]!.length).trim();
        if (left) {
          const leftValue = tryEvaluate(left, { angleUnit: "rad" });
          if (leftValue.ok) {
            const pct = leftValue.value!.times(x).div(100);
            return before + pct.toString();
          }
        }
        return before + x.div(100).toString();
      }
    }
    return before + x.div(100).toString();
  } catch {
    return expr + "%";
  }
}

interface EngineOptions {
  angleUnit: AngleUnit;
  implicitMultiplication: boolean;
  /** INT-02: behavior.repeatedEquals — "=" again re-applies the last op. */
  repeatedEquals: boolean;
  displayPrecision: number;
  sciNotation: "auto" | "always" | "never";
  thousandsSeparator: boolean;
}

function compute(
  expression: string,
  opts: EngineOptions,
): { value: string; error: string | null } {
  const r = tryEvaluate(expression, {
    angleUnit: opts.angleUnit,
    implicitMultiplication: opts.implicitMultiplication,
  });
  if (r.ok) {
    return {
      value: formatDecimal(r.value!, {
        displayPrecision: opts.displayPrecision,
        sciNotation: opts.sciNotation,
        thousandsSeparator: opts.thousandsSeparator,
      }),
      error: null,
    };
  }
  return { value: "Error", error: r.error?.message ?? "Error" };
}

/**
 * ENG-14 fix: find the last top-level BINARY operator using the engine's own
 * tokenizer, so operators inside number literals ("1e-5") or word operators
 * ("mod", "and", "<<") are classified correctly.
 * Returns { op, operand } or null.
 */
function findLastTopLevelOperator(
  expr: string,
): { op: string; operand: string } | null {
  let tokens;
  try {
    tokens = tokenize(expr);
  } catch {
    return null;
  }
  // walk from the end, tracking paren depth
  let depth = 0;
  let argDepth = 0;
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i]!;
    if (t.type === "RPAREN") {
      depth++;
      continue;
    }
    if (t.type === "LPAREN") {
      depth--;
      if (depth < 0) return null; // unbalanced
      continue;
    }
    if (t.type === "COMMA") {
      argDepth++;
      continue;
    }
    if (depth > 0 || argDepth > 0) continue; // inside parens/function args
    if (t.type === "EOF") continue;
    if (t.type === "OPERATOR" && OPERATORS.includes(t.value)) {
      // skip unary sign: at start, or after another operator/open paren/comma
      if (t.value === "-" || t.value === "+") {
        const prev = tokens[i - 1];
        if (
          !prev ||
          prev.type === "EOF" ||
          (prev.type === "OPERATOR" && OPERATORS.includes(prev.value)) ||
          prev.type === "LPAREN" ||
          prev.type === "COMMA"
        ) {
          continue;
        }
      }
      // operand = the source text after this operator
      const operand = expr.slice(t.position + t.value.length).trim();
      if (!operand) return null;
      return { op: t.value, operand };
    }
    if (t.type === "IDENTIFIER" && ["mod", "and", "or", "xor"].includes(t.value.toLowerCase())) {
      const operand = expr.slice(t.position + t.value.length).trim();
      if (!operand) return null;
      return { op: t.value.toLowerCase(), operand };
    }
  }
  return null;
}

function reducer(state: CalcState, action: CalcAction): CalcState {
  switch (action.type) {
    case "INPUT": {
      const token = action.token;
      // ENG-18: "%" in Standard mode = percentage, not modulo.
      if (token === "%" && state.mode === "standard" && !state.justEvaluated) {
        return { ...state, expression: applyPercent(state.expression), error: null };
      }
      if (token === "%" && state.mode === "standard" && state.justEvaluated) {
        // percent of the current result: 200 = -> "%" -> 2 (200% = 2.0? no: 200% of result)
        const pct = (() => {
          try {
            return new Decimal(state.result).div(100).toString();
          } catch {
            return state.result;
          }
        })();
        return { ...state, expression: pct, result: pct, justEvaluated: false, error: null };
      }
      // If a previous evaluation just completed...
      if (state.justEvaluated) {
        // UI-13 fix: after an ERROR, any input starts fresh — never continue
        // building "Error+5" expressions.
        if (state.error) {
          if (isOperatorToken(token)) {
            return { ...state, expression: `0${token}`, justEvaluated: false, error: null };
          }
          return { ...state, expression: token, justEvaluated: false, error: null };
        }
        if (isOperatorToken(token)) {
          // Continue from the result.
          return {
            ...state,
            expression: state.result + token,
            justEvaluated: false,
            error: null,
          };
        }
        if (isDigitToken(token) || token === "(") {
          // Start a fresh expression.
          return { ...state, expression: token, justEvaluated: false, error: null };
        }
        // Functions / constants: start fresh, prefixed.
        return {
          ...state,
          expression: token,
          justEvaluated: false,
          error: null,
        };
      }
      return { ...state, expression: state.expression + token, error: null };
    }
    case "CLEAR_ALL":
      return { ...INITIAL, mode: state.mode, angleUnit: state.angleUnit, memory: state.memory };
    case "CLEAR_ENTRY": {
      // Remove the trailing number / token group.
      const expr = state.expression;
      if (expr.length === 0) return { ...state, result: "0" };
      // UI-12 fix: the trailing number match must also consume an INCOMPLETE
      // exponent ("2+3e" -> "2+", not "2+e"). Also strip a trailing identifier
      // (function/constant name) so CE behaves like "clear entry".
      const m = expr.match(/(?:\d+(?:\.\d*)?(?:[eE][+-]?)?|\.\d+(?:[eE][+-]?)?|[a-zA-Z_][a-zA-Z0-9_]*|\.)$/);
      if (m && m[0]) {
        return { ...state, expression: expr.slice(0, expr.length - m[0].length) };
      }
      return { ...state, expression: expr.slice(0, -1) };
    }
    case "BACKSPACE": {
      if (state.justEvaluated) {
        return { ...state, justEvaluated: false };
      }
      return { ...state, expression: state.expression.slice(0, -1), error: null };
    }
    case "EVALUATE": {
      const expr = state.expression.trim();
      if (!expr) return state;
      // Repeat-equals: if just evaluated and we have a last op+operand, apply.
      // INT-02: gated by the behavior.repeatedEquals setting.
      if (state.justEvaluated && state.lastOp && state.lastOperand && state.engineOpts.repeatedEquals) {
        const nextExpr = `${state.result}${state.lastOp}${state.lastOperand}`;
        const { value, error } = compute(nextExpr, state.engineOpts);
        return {
          ...state,
          expression: nextExpr,
          result: value,
          error,
          justEvaluated: true,
        };
      }
      const { value, error } = compute(expr, state.engineOpts);
      // Capture last op + operand for repeat-equals (ENG-14: tokenizer-based).
      const last = findLastTopLevelOperator(expr);
      return {
        ...state,
        result: value,
        error,
        justEvaluated: true,
        lastOp: last?.op ?? null,
        lastOperand: last?.operand ?? null,
      };
    }
    case "SET_MODE":
      return { ...state, mode: action.mode };
    case "SET_ANGLE":
      return {
        ...state,
        angleUnit: action.unit,
        engineOpts: { ...state.engineOpts, angleUnit: action.unit },
      };
    case "SYNC_ENGINE_OPTS":
      // Pure reducer: settings-derived engine options live in state (they
      // used to be mirrored into a ref during render, which violated
      // React's concurrent-rendering contract).
      return { ...state, engineOpts: { ...state.engineOpts, ...action.opts } };
    case "MEMORY_OP": {
      // ENG-17 fix: memory arithmetic in Decimal on the string register —
      // MS on a 30-digit result no longer truncates to 16 digits.
      const mem = (() => {
        try {
          return new Decimal(state.memory);
        } catch {
          return new Decimal(0);
        }
      })();
      const current = (() => {
        try {
          const d = new Decimal(state.result);
          return d.isFinite() ? d : new Decimal(0);
        } catch {
          return new Decimal(0);
        }
      })();
      switch (action.op) {
        case "MC":
          return { ...state, memory: "0" };
        case "MR":
          return {
            ...state,
            expression: state.justEvaluated
              ? state.memory
              : state.expression + state.memory,
            justEvaluated: false,
          };
        case "M+":
          return { ...state, memory: mem.plus(current).toString() };
        case "M-":
          return { ...state, memory: mem.minus(current).toString() };
        case "MS":
          return { ...state, memory: current.toString() };
        default:
          return state;
      }
    }
    case "APPLY_FUNCTION": {
      const name = action.name;
      if (action.wrap) {
        // Wrap the current expression: name(expr)
        if (state.justEvaluated || !state.expression) {
          return {
            ...state,
            expression: `${name}(${state.result})`,
            justEvaluated: false,
            error: null,
          };
        }
        return {
          ...state,
          expression: `${name}(${state.expression})`,
          error: null,
        };
      }
      // Append a function call with empty args placeholder.
      return {
        ...state,
        expression: (state.justEvaluated ? "" : state.expression) + `${name}(`,
        justEvaluated: false,
        error: null,
      };
    }
    case "LOAD_EXPRESSION":
      return {
        ...state,
        expression: action.expression,
        result: action.result ?? state.result,
        justEvaluated: false,
        error: null,
      };
    case "TOGGLE_SIGN": {
      const expr = state.justEvaluated ? state.result : state.expression;
      // Try to wrap the whole expression in -( ... ) if non-empty.
      if (!expr) return state;
      // ENG-15 fix: only unwrap "-(...)" when the outer parens are BALANCED
      // (the old check accepted any "-(" prefix + ")" suffix, so ± on
      // "-(5)*(3)" produced the corrupted "5)*(3").
      if (expr.startsWith("-(") && expr.endsWith(")")) {
        let depth = 0;
        let balanced = true;
        for (let i = 0; i < expr.length; i++) {
          if (expr[i] === "(") depth++;
          else if (expr[i] === ")") depth--;
          if (depth === 0 && i < expr.length - 1) {
            balanced = false; // outer parens close before the end
            break;
          }
        }
        if (balanced && depth === 0) {
          return { ...state, expression: expr.slice(2, -1), justEvaluated: false };
        }
      }
      return { ...state, expression: `-(${expr})`, justEvaluated: false };
    }
    case "SET_MEMORY":
      return { ...state, memory: action.value };
    case "SET_RESULT":
      return { ...state, result: action.result, justEvaluated: true };
    case "CLEAR_ERROR":
      return { ...state, error: null };
    default:
      return state;
  }
}

interface CalculatorContextValue {
  state: CalcState;
  dispatch: React.Dispatch<CalcAction>;
  preview: { value: string; error: string | null } | null;
  saveToHistory: () => Promise<void>;
}

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

const RECOVERY_DEBOUNCE_SERVER_MS = 2500; // SEC-05: was 500ms — recovery posts
const HISTORY_QUEUE_KEY = "calc.history.queue";
const HISTORY_QUEUE_CAP = 200;

export function CalculatorProvider({ children }: { children: ReactNode }) {
  const { settings, loaded } = useSettings();
  // v1.1.0 consent enforcement: history + recovery persistence is gated on
  // the user's storage choice ("history" category).
  const { allows } = useConsent();
  const [state, dispatchRaw] = useReducer(reducer, INITIAL);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPostedSnapshot = useRef<string>("");
  const allowHistory = allows("history");

  // INT-02: consume the persisted settings.
  useEffect(() => {
    if (!loaded) return;
    // angle unit + default mode (initial load only for mode)
    dispatchRaw({ type: "SET_ANGLE", unit: settings.general.angleUnit });
    dispatchRaw({ type: "SET_MODE", mode: settings.general.defaultMode });
    // rounding mode (Decimal global config)
    applyBehaviorSettings(settings.behavior.roundingMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  useEffect(() => {
    if (loaded) {
      dispatchRaw({ type: "SET_ANGLE", unit: settings.general.angleUnit });
    }
  }, [loaded, settings.general.angleUnit]);

  useEffect(() => {
    applyBehaviorSettings(settings.behavior.roundingMode);
  }, [settings.behavior.roundingMode]);

  // INT-02: feed the persisted settings into the reducer state so the
  // (pure) engine options used by EVALUATE always match the user's
  // preferences. `angleUnit` is handled by SET_ANGLE above.
  useEffect(() => {
    dispatchRaw({
      type: "SYNC_ENGINE_OPTS",
      opts: {
        implicitMultiplication: settings.behavior.implicitMultiplication,
        repeatedEquals: settings.behavior.repeatedEquals,
        displayPrecision: settings.behavior.displayPrecision,
        sciNotation: settings.display.sciNotation,
        thousandsSeparator: settings.general.thousandsSeparator,
      },
    });
  }, [
    settings.behavior.implicitMultiplication,
    settings.behavior.repeatedEquals,
    settings.behavior.displayPrecision,
    settings.display.sciNotation,
    settings.general.thousandsSeparator,
  ]);

  const dispatch = dispatchRaw;

  // Live preview of the current expression (only when it would differ from
  // the committed result).
  const preview =
    state.expression.trim().length === 0 || state.justEvaluated
      ? null
      : (() => {
          const r = tryEvaluate(state.expression, {
            angleUnit: state.angleUnit,
            implicitMultiplication: settings.behavior.implicitMultiplication,
          });
          return r.ok
            ? {
                value: formatDecimal(r.value!, {
                  displayPrecision: settings.behavior.displayPrecision,
                  sciNotation: settings.display.sciNotation,
                  thousandsSeparator: settings.general.thousandsSeparator,
                }),
                error: null,
              }
            : { value: "", error: r.error?.message ?? "Error" };
        })();

  // INT-01 fix: recovery snapshot in the shape the API actually accepts
  // (memory as a record of strings, updatedAt ISO timestamp). SEC-05: server
  // posts are debounced at 2.5s — the old 500ms beacon during typing ate the
  // shared rate budget. localStorage stays fast (400ms).
  useEffect(() => {
    // v1.1.0 consent gate: when the history category is not allowed, NO
    // snapshot is written anywhere (localStorage or server).
    if (!allowHistory) return;
    const payload = {
      expression: state.expression,
      result: state.result,
      mode: state.mode,
      angleUnit: state.angleUnit,
      memory: { M: state.memory },
      version: 1,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem("calc.recovery", JSON.stringify(payload));
    } catch {
      /* ignore */
    }
    const serialized = JSON.stringify(payload);
    if (serialized === lastPostedSnapshot.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      lastPostedSnapshot.current = serialized;
      try {
        void fetch("/api/recovery", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: serialized,
        }).catch(() => {});
      } catch {
        /* offline — local snapshot already saved */
      }
    }, RECOVERY_DEBOUNCE_SERVER_MS);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [state.expression, state.result, state.mode, state.angleUnit, state.memory, allowHistory]);

  const saveToHistory = useCallback(async () => {
    // INT-02: privacy.saveHistory + general.autoSaveHistory gate persistence.
    // v1.1.0: consent (history category) gates it too.
    if (!allowHistory || !settings.privacy.saveHistory || !settings.general.autoSaveHistory) return;
    const expr = state.expression.trim();
    if (!expr) return;
    try {
      const res = await fetch("/api/history", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expression: expr,
          mode: state.mode,
          angleUnit: state.angleUnit,
        }),
      });
      if (!res.ok && res.status >= 500) throw new Error("server error");
    } catch {
      // offline — queue in localStorage (INT-05: capped)
      try {
        const q = JSON.parse(localStorage.getItem(HISTORY_QUEUE_KEY) ?? "[]");
        if (Array.isArray(q) && q.length < HISTORY_QUEUE_CAP) {
          q.push({ expression: expr, mode: state.mode, angleUnit: state.angleUnit });
          localStorage.setItem(HISTORY_QUEUE_KEY, JSON.stringify(q));
        }
      } catch {
        /* ignore */
      }
    }
  }, [state.expression, state.mode, state.angleUnit, settings.privacy.saveHistory, settings.general.autoSaveHistory, allowHistory]);

  // On evaluate, save to history.
  useEffect(() => {
    if (state.justEvaluated && state.expression && !state.error) {
      void saveToHistory();
    }
  }, [state.justEvaluated, state.expression, state.error, saveToHistory]);

  return (
    <CalculatorContext.Provider value={{ state, dispatch, preview, saveToHistory }}>
      {children}
    </CalculatorContext.Provider>
  );
}

export function useCalculator(): CalculatorContextValue {
  const ctx = useContext(CalculatorContext);
  if (!ctx) throw new Error("useCalculator must be used within CalculatorProvider");
  return ctx;
}
