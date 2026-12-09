// src/hooks/useThemes.ts
// Fetches available themes and applies the selected theme.
//
// INT-03 fix (Link 3): a theme is applied by writing its configuration to the
// document root as CSS custom properties (src/lib/theme-vars.ts) — the same
// path for built-in AND custom themes. The old implementation only set
// `data-theme="<name>"` and relied on hardcoded CSS blocks, so custom themes
// could never render.
//
// The last-applied variables are cached in localStorage and re-applied by an
// inline script in layout.tsx before hydration (no theme flash on reload).

"use client";

import { useEffect, useState, useCallback } from "react";
import {
  themeConfigToCssVars,
  applyThemeVars,
  type ThemeConfigurationLike,
} from "@/lib/theme-vars";
import { useConsent } from "@/hooks/useConsent";

export interface ThemeSummary {
  id: string;
  name: string;
  description: string | null;
  isBuiltIn: boolean;
  isDefault: boolean;
  category: string;
  /** API-18 fix: parsed configuration object (was a JSON string). */
  configuration: ThemeConfigurationLike | null;
}

const THEME_KEY = "calc.theme";
const THEME_VARS_KEY = "calc.theme.vars";

function applyThemeToDocument(
  name: string,
  config: ThemeConfigurationLike | null,
  allowPersist: boolean,
): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", name);
  const vars = config ? themeConfigToCssVars(config) : null;
  applyThemeVars(vars);
  // v1.1.0 consent gate: with the preferences category off, the theme applies
  // for this session only — nothing is written to the browser.
  if (!allowPersist) return;
  try {
    localStorage.setItem(THEME_KEY, name);
    if (vars) localStorage.setItem(THEME_VARS_KEY, JSON.stringify(vars));
    else localStorage.removeItem(THEME_VARS_KEY);
  } catch {
    /* storage full/blocked — theme still applies for this session */
  }
}

export function useThemes() {
  const [themes, setThemes] = useState<ThemeSummary[]>([]);
  const [activeName, setActiveName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const { allows } = useConsent();
  const allowPersist = allows("preferences");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/themes");
      const data = await res.json();
      const list: ThemeSummary[] = data.themes ?? [];
      setThemes(list);
      setActiveName((current) => {
        // keep the user's saved choice; otherwise fall back to the DB default
        if (current && list.some((t) => t.name === current)) return current;
        const def = list.find((t) => t.isDefault) ?? list[0];
        return def?.name ?? "Light";
      });
    } catch {
      // offline — keep current
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // restore saved selection before the fetch resolves (inline layout script
    // already applied the cached vars pre-hydration; this keeps state in sync)
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved) setActiveName(saved);
    } catch {
      /* ignore */
    }
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!activeName) return;
    const theme = themes.find((t) => t.name === activeName);
    if (themes.length > 0) {
      applyThemeToDocument(activeName, theme?.configuration ?? null, allowPersist);
    } else {
      // themes not loaded yet — keep whatever the pre-hydration script applied
      if (allowPersist) {
        try {
          localStorage.setItem(THEME_KEY, activeName);
        } catch {
          /* ignore */
        }
      }
    }
  }, [activeName, themes, allowPersist]);

  const applyTheme = useCallback((name: string) => {
    setActiveName(name);
  }, []);

  return { themes, activeName, applyTheme, refresh, loading };
}
