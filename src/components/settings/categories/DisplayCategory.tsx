// src/components/settings/categories/DisplayCategory.tsx
// INT-02 fix: the old controls (showExpressionPreview, scientificNotation,
// fontSize) referenced non-existent schema fields. The real display fields
// (appearance, showExpressionLine, showTimestamp, sciNotation) are now
// exposed AND consumed by the LCD display.

"use client";

import type { Settings } from "@/lib/validation/settings";
import { Field, SectionTitle, SettingRow } from "./shared";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DisplayCategory({
  settings,
  update,
}: {
  settings: Settings;
  update: <K extends keyof Settings>(s: K, v: Partial<Settings[K]>) => void;
}) {
  return (
    <div className="space-y-4">
      <SectionTitle title="Display" description="How results are shown on the LCD." />
      <Field label="Appearance" hint="Visual style of the result display.">
        <Select
          value={settings.display.appearance}
          onValueChange={(v) => update("display", { appearance: v as Settings["display"]["appearance"] })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="modern-digital">Modern digital</SelectItem>
            <SelectItem value="classic-lcd">Classic LCD</SelectItem>
            <SelectItem value="minimal">Minimal</SelectItem>
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <SettingRow
        label="Show expression line"
        hint="Small line above the result."
      >
        <Switch
          checked={settings.display.showExpressionLine}
          onCheckedChange={(v) => update("display", { showExpressionLine: v })}
          aria-label="Show expression line"
        />
      </SettingRow>
      <SettingRow
        label="Show timestamps in history"
        hint="Display when each entry was calculated."
      >
        <Switch
          checked={settings.display.showTimestamp}
          onCheckedChange={(v) => update("display", { showTimestamp: v })}
          aria-label="Show timestamps in history"
        />
      </SettingRow>
      <Field label="Scientific notation" hint="When to render results as 1.23e+15.">
        <Select
          value={settings.display.sciNotation}
          onValueChange={(v) => update("display", { sciNotation: v as Settings["display"]["sciNotation"] })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto (very large/small only)</SelectItem>
            <SelectItem value="always">Always</SelectItem>
            <SelectItem value="never">Never</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
