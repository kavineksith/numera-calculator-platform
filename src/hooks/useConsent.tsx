// src/hooks/useConsent.tsx
// React context for the consent engine. Mounted inside Providers above
// SettingsProvider (settings persistence consults the consent state).
//
// SSR-safe: on the server, regime detection uses empty tz/lang and consent
// is undecided; the banner renders only after mount.

"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  loadConsent,
  saveConsent,
  clearConsent,
  acceptAll,
  rejectAll,
  defaultChoicesFor,
  type ConsentState,
  type ConsentChoices,
  type Regime,
  type RegimeId,
} from "@/lib/consent";

interface ConsentContextValue {
  consent: ConsentState | null;
  regime: Regime;
  decided: boolean;
  /** Which optional categories may currently be persisted. Undecided +
   *  opt-in regime => all optional persistence is withheld. */
  allows: (c: "preferences" | "history" | "backgrounds") => boolean;
  setChoices: (choices: ConsentChoices) => void;
  acceptAll: () => void;
  rejectAll: () => void;
  reset: () => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  // First render (also the server render): no tz/lang, undecided.
  const [state, setState] = useState<ConsentState | null>(null);
  const [regime, setRegime] = useState<Regime | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const lang = navigator.language ?? "";
    const { state: loaded, regime: r } = loadConsent(browserStorage(), tz, lang);
    setState(loaded);
    setRegime(r);
    setHydrated(true);
  }, []);

  const currentRegime: Regime = useMemo(
    () =>
      regime ?? {
        id: "general-strict" as RegimeId,
        name: "Other regions",
        law: "Strictest-common-denominator policy (treated as opt-in)",
        mode: "opt-in",
        rights: [],
        timezones: [],
        languages: [],
      },
    [regime],
  );

  const allows = useCallback(
    (c: "preferences" | "history" | "backgrounds") => {
      if (!state) {
        // No decision yet: opt-in regimes withhold optional storage; opt-out
        // notice regimes proceed (permitted default under their notice model)
        // until the user makes an explicit choice.
        return currentRegime.mode === "opt-out-notice"
          ? defaultChoicesFor(currentRegime)[c]
          : false;
      }
      return state.choices[c];
    },
    [state, currentRegime],
  );

  const setChoices = useCallback(
    (choices: ConsentChoices) => {
      const next: ConsentState = {
        version: 1,
        decidedAt: new Date().toISOString(),
        regime: currentRegime.id,
        regionLabel: currentRegime.name,
        choices,
      };
      setState(next);
      saveConsent(browserStorage(), next);
    },
    [currentRegime],
  );

  const acceptAllFn = useCallback(() => {
    setChoices(acceptAll());
  }, [setChoices]);

  const rejectAllFn = useCallback(() => {
    setChoices(rejectAll());
  }, [setChoices]);

  const reset = useCallback(() => {
    clearConsent(browserStorage());
    setState(null);
  }, []);

  return (
    <ConsentContext.Provider
      value={{
        consent: state,
        regime: currentRegime,
        decided: hydrated && state !== null,
        allows,
        setChoices,
        acceptAll: acceptAllFn,
        rejectAll: rejectAllFn,
        reset,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error("useConsent must be used within ConsentProvider");
  return ctx;
}
