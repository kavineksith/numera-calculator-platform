// src/hooks/useSettings.ts
// Settings loaded ONCE per application and shared through React context
// (UI-06 fix: StandardCalculator/ScientificCalculator/SettingsDialog used to
// each instantiate their own useSettings() — 3-4 duplicate /api/settings
// fetches on every mount and mode switch, with drift between copies).
//
// SettingsProvider lives in Providers.tsx; components consume via useSettings().

"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
// BUGFIX (CSP): import DEFAULT_SETTINGS from the zod-free module. The previous
// import from "@/lib/validation/settings" was a VALUE import that pulled the
// whole zod runtime into the client bundle; zod's startup JIT probe calls
// `new Function("")`, which our CSP (no 'unsafe-eval') blocks — logging a
// Content-Security-Policy console error on every page load.
import { DEFAULT_SETTINGS } from "@/lib/settings-defaults";
import type { Settings } from "@/lib/validation/settings";
import { useConsent } from "@/hooks/useConsent";

interface SettingsContextValue {
  settings: Settings;
  loaded: boolean;
  dirty: boolean;
  save: (next: Settings) => Promise<void>;
  reset: () => Promise<void>;
  update: <K extends keyof Settings>(section: K, value: Partial<Settings[K]>) => void;
  refresh: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  // v1.1.0 consent enforcement: saving preferences is gated on the user's
  // storage choice. Deletion (reset) is NEVER gated — exercising the erasure
  // right must always be possible.
  const { allows } = useConsent();

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setSettings({ ...DEFAULT_SETTINGS, ...data });
        // v1.1.0 consent gate: only CACHE the fetched settings when the
        // preferences category is allowed (this write is a persistence
        // surface like any other).
        if (allows("preferences")) {
          try {
            localStorage.setItem("calc.settings", JSON.stringify(data));
          } catch {
            /* ignore */
          }
        }
      }
    } catch {
      try {
        const cached = localStorage.getItem("calc.settings");
        if (cached) {
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(cached) });
        }
      } catch {
        /* ignore */
      }
    } finally {
      setLoaded(true);
    }
  }, [allows]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(async (next: Settings) => {
    setSettings(next);
    setDirty(false);
    // Consent gate: when preferences are not allowed, the choice lives in
    // memory only (this session). Nothing is written to the browser or DB.
    if (!allows("preferences")) return;
    try {
      localStorage.setItem("calc.settings", JSON.stringify(next));
    } catch {
      /* ignore */
    }
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      });
    } catch {
      // offline — cached locally, will sync later
    }
  }, [allows]);

  const reset = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    setDirty(false);
    try {
      await fetch("/api/settings", { method: "DELETE" });
    } catch {
      /* ignore */
    }
  }, []);

  const update = useCallback(
    <K extends keyof Settings>(section: K, value: Partial<Settings[K]>) => {
      setSettings((prev) => ({ ...prev, [section]: { ...prev[section], ...value } }));
      setDirty(true);
    },
    [],
  );

  return (
    <SettingsContext.Provider value={{ settings, loaded, dirty, save, reset, update, refresh }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
