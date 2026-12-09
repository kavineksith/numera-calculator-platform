// src/components/settings/categories/AccessibilityCategory.tsx
// INT-02 fix: reduceMotion did not exist in the schema (the real field is
// reducedMotion); highContrast, largeText and announceResults are now wired:
// reducedMotion/largeText set root attributes consumed by themes.css,
// highContrast selects the High Contrast theme, announceResults gates the
// screen-reader LiveRegion.

"use client";

import type { Settings } from "@/lib/validation/settings";
import { SectionTitle, SettingRow } from "./shared";
import { Switch } from "@/components/ui/switch";
import { useThemes } from "@/hooks/useThemes";
import { useEffect } from "react";

export function AccessibilityCategory({
  settings,
  update,
}: {
  settings: Settings;
  update: <K extends keyof Settings>(s: K, v: Partial<Settings[K]>) => void;
}) {
  const { applyTheme } = useThemes();

  // INT-02: highContrast switches to the High Contrast built-in theme;
  // turning it off returns to the default Light theme.
  useEffect(() => {
    if (settings.accessibility.highContrast) {
      applyTheme("High Contrast");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.accessibility.highContrast]);

  return (
    <div className="space-y-4">
      <SectionTitle title="Accessibility" description="WCAG 2.2 AA compliance options." />
      <SettingRow
        label="Reduced motion"
        hint="Disables transitions and animations."
      >
        <Switch
          checked={settings.accessibility.reducedMotion}
          onCheckedChange={(v) => update("accessibility", { reducedMotion: v })}
          aria-label="Reduced motion"
        />
      </SettingRow>
      <SettingRow
        label="High contrast theme"
        hint="Switches to the black/yellow High Contrast theme."
      >
        <Switch
          checked={settings.accessibility.highContrast}
          onCheckedChange={(v) => {
            update("accessibility", { highContrast: v });
            if (!v) applyTheme("Light");
          }}
          aria-label="High contrast theme"
        />
      </SettingRow>
      <SettingRow
        label="Large text"
        hint="Bumps the result font size."
      >
        <Switch
          checked={settings.accessibility.largeText}
          onCheckedChange={(v) => update("accessibility", { largeText: v })}
          aria-label="Large text"
        />
      </SettingRow>
      <SettingRow
        label="Announce results (screen reader)"
        hint="Live region reads out each result."
      >
        <Switch
          checked={settings.accessibility.announceResults}
          onCheckedChange={(v) => update("accessibility", { announceResults: v })}
          aria-label="Announce results"
        />
      </SettingRow>
    </div>
  );
}
