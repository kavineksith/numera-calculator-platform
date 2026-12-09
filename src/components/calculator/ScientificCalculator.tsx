// src/components/calculator/ScientificCalculator.tsx
// Scientific calculator: powers, roots, factorial, abs, trig (incl. hyperbolic
// + inverses), logarithms, exp, constants, DEG/RAD toggle, parentheses.
//
// UI-01 fix: the "logₙ" button now inserts logb( (arbitrary-base logarithm);
// it previously inserted log( — base 10 — duplicating the log₁₀ button and
// making logb unreachable from the UI.
// UI-02 fix: equals side effects (sound/TTS) react to the evaluated state,
// not the pre-dispatch snapshot.
// UI-08 fix: every scientific button carries an aria-label (README claims
// "aria-label on every interactive element" — now true).
// UI-11 fix: the "mod" button inserts the word operator "mod " (mathematical
// modulo) instead of "%" (JS-style remainder) — two DIFFERENT operators in
// this engine.

"use client";

import { useEffect, useRef } from "react";
import { CalculatorButton } from "./CalculatorButton";
import { useCalculator } from "@/context/CalculatorContext";
import { useAudio } from "@/hooks/useAudio";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";

export function ScientificCalculator() {
  const { state, dispatch } = useCalculator();
  const { settings } = useSettings();
  const audio = useAudio(settings.audio);

  const announcedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!state.justEvaluated) return;
    const key = `${state.expression}=${state.result}`;
    if (announcedRef.current === key) return;
    announcedRef.current = key;
    audio.resultSound();
    if (!state.error) audio.speak(state.result);
    else audio.errorSound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.justEvaluated, state.result, state.expression, state.error]);

  const input = (token: string, variant?: "number" | "operator" | "function") => {
    dispatch({ type: "INPUT", token });
    if (variant === "operator") audio.operatorSound();
    else audio.click();
  };
  const fn = (name: string, wrap = true) => {
    dispatch({ type: "APPLY_FUNCTION", name, wrap });
    audio.click();
  };

  const Btn = CalculatorButton;

  return (
    <div className="space-y-2">
      {/* DEG/RAD + clears row */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Toggle angle unit"
          onClick={() => {
            dispatch({ type: "SET_ANGLE", unit: state.angleUnit === "deg" ? "rad" : "deg" });
            audio.click();
          }}
          className={cn(
            "rounded-md px-2 py-2 text-sm font-semibold border transition-colors",
            "border-[var(--calc-border)] hover:bg-[var(--calc-btn)]",
          )}
          style={{ borderRadius: "var(--calc-radius)" }}
        >
          {state.angleUnit === "deg" ? "DEG" : "RAD"}
        </button>
        <Btn variant="destructive" ariaLabel="All clear" onClick={() => { dispatch({ type: "CLEAR_ALL" }); audio.click(); }}>AC</Btn>
        <Btn variant="function" ariaLabel="Backspace" onClick={() => { dispatch({ type: "BACKSPACE" }); audio.click(); }}>⌫</Btn>
        <Btn variant="operator" ariaLabel="Equals" onClick={() => dispatch({ type: "EVALUATE" })}>=</Btn>
      </div>

      {/* v1.2.0 responsive structure: on portrait phones the function grid
          stacks above the digit grid (as before). From sm up — which covers
          every landscape phone, tablet and desktop — the two panels sit SIDE
          BY SIDE (5fr functions | 4fr digits), cutting the keypad height
          almost in half so landscape mode fits without scrolling. */}
      <div className="grid gap-2 sm:gap-3 sm:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] sm:items-start">
        {/* Scientific functions grid (UI-08: every button has an aria-label) */}
        <div className="calc-keypad calc-keypad-functions grid grid-cols-5 gap-2 sm:gap-3 content-start">
        <Btn variant="function" ariaLabel="Square root" onClick={() => fn("sqrt")}>√</Btn>
        <Btn variant="function" ariaLabel="Cube root" onClick={() => fn("cbrt")}>∛</Btn>
        <Btn variant="function" ariaLabel="Nth root" onClick={() => fn("nthroot", false)}>ⁿ√</Btn>
        <Btn variant="function" ariaLabel="Power" onClick={() => input("^", "function")}>x^y</Btn>
        <Btn variant="function" ariaLabel="Square" onClick={() => fn("sqr")}>x²</Btn>

        <Btn variant="function" ariaLabel="Cube" onClick={() => fn("cube")}>x³</Btn>
        <Btn variant="function" ariaLabel="Factorial" onClick={() => fn("fact")}>n!</Btn>
        <Btn variant="function" ariaLabel="Absolute value" onClick={() => fn("abs")}>|x|</Btn>
        <Btn variant="function" ariaLabel="Reciprocal" onClick={() => fn("inv")}>1/x</Btn>
        <Btn variant="function" ariaLabel="Modulo" onClick={() => input(" mod ", "function")}>mod</Btn>

        <Btn variant="function" ariaLabel="Sine" onClick={() => fn("sin")}>sin</Btn>
        <Btn variant="function" ariaLabel="Cosine" onClick={() => fn("cos")}>cos</Btn>
        <Btn variant="function" ariaLabel="Tangent" onClick={() => fn("tan")}>tan</Btn>
        <Btn variant="function" ariaLabel="Arc sine" onClick={() => fn("asin")}>sin⁻¹</Btn>
        <Btn variant="function" ariaLabel="Arc cosine" onClick={() => fn("acos")}>cos⁻¹</Btn>

        <Btn variant="function" ariaLabel="Arc tangent" onClick={() => fn("atan")}>tan⁻¹</Btn>
        <Btn variant="function" ariaLabel="Hyperbolic sine" onClick={() => fn("sinh")}>sinh</Btn>
        <Btn variant="function" ariaLabel="Hyperbolic cosine" onClick={() => fn("cosh")}>cosh</Btn>
        <Btn variant="function" ariaLabel="Hyperbolic tangent" onClick={() => fn("tanh")}>tanh</Btn>
        <Btn variant="function" ariaLabel="Logarithm with base" onClick={() => fn("logb", false)}>logₙ</Btn>

        <Btn variant="function" ariaLabel="Base 10 logarithm" onClick={() => fn("log10")}>log₁₀</Btn>
        <Btn variant="function" ariaLabel="Natural logarithm" onClick={() => fn("ln")}>ln</Btn>
        <Btn variant="function" ariaLabel="E to the power" onClick={() => fn("exp")}>eˣ</Btn>
        <Btn variant="function" ariaLabel="Pi constant" onClick={() => input("pi")}>π</Btn>
        <Btn variant="function" ariaLabel="Euler's number" onClick={() => input("e")}>e</Btn>

        <Btn variant="function" ariaLabel="Golden ratio" onClick={() => input("phi")}>φ</Btn>
        <Btn variant="function" ariaLabel="Euler-Mascheroni constant" onClick={() => input("gamma")}>γ</Btn>
        <Btn variant="function" ariaLabel="Open parenthesis" onClick={() => input("(", "function")}>(</Btn>
        <Btn variant="function" ariaLabel="Close parenthesis" onClick={() => input(")", "function")}>)</Btn>
        <Btn variant="function" ariaLabel="Comma" onClick={() => input(",", "function")}>,</Btn>
        </div>

        {/* Digits + operators */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3 content-start">
        <Btn ariaLabel="Seven" onClick={() => input("7")}>7</Btn>
        <Btn ariaLabel="Eight" onClick={() => input("8")}>8</Btn>
        <Btn ariaLabel="Nine" onClick={() => input("9")}>9</Btn>
        <Btn variant="operator" ariaLabel="Divide" onClick={() => input("/", "operator")}>÷</Btn>

        <Btn ariaLabel="Four" onClick={() => input("4")}>4</Btn>
        <Btn ariaLabel="Five" onClick={() => input("5")}>5</Btn>
        <Btn ariaLabel="Six" onClick={() => input("6")}>6</Btn>
        <Btn variant="operator" ariaLabel="Multiply" onClick={() => input("*", "operator")}>×</Btn>

        <Btn ariaLabel="One" onClick={() => input("1")}>1</Btn>
        <Btn ariaLabel="Two" onClick={() => input("2")}>2</Btn>
        <Btn ariaLabel="Three" onClick={() => input("3")}>3</Btn>
        <Btn variant="operator" ariaLabel="Subtract" onClick={() => input("-", "operator")}>−</Btn>

        <Btn ariaLabel="Zero" onClick={() => input("0")}>0</Btn>
        <Btn ariaLabel="Decimal point" onClick={() => input(".")}>.</Btn>
        <Btn ariaLabel="Toggle sign" onClick={() => { dispatch({ type: "TOGGLE_SIGN" }); audio.click(); }}>±</Btn>
        <Btn variant="operator" ariaLabel="Add" onClick={() => input("+", "operator")}>+</Btn>
        </div>
      </div>
    </div>
  );
}
