// src/components/settings/categories/GeneralCategory.tsx
// INT-02 fix: every control now binds to a REAL settings schema field
// (general.precision did not exist — display precision lives in
// behavior.displayPrecision; thousandsSeparator and autoSaveHistory were
// never exposed).

"use client";

import type { Settings } from "@/lib/validation/settings";
import { Field, SectionTitle, SettingRow } from "./shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export function GeneralCategory({
  settings,
  update,
}: {
  settings: Settings;
  update: <K extends keyof Settings>(s: K, v: Partial<Settings[K]>) => void;
}) {
  return (
    <div className="space-y-4">
      <SectionTitle title="General" description="Default calculator behaviour." />
      <Field label="Default mode" hint="Mode the calculator starts in.">
        <Select
          value={settings.general.defaultMode}
          onValueChange={(v) => update("general", { defaultMode: v as Settings["general"]["defaultMode"] })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="scientific">Scientific</SelectItem>
            <SelectItem value="advanced">Advanced</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="Default angle unit" hint="Applied to trigonometric functions.">
        <Select
          value={settings.general.angleUnit}
          onValueChange={(v) => update("general", { angleUnit: v as "deg" | "rad" })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="rad">Radians</SelectItem>
            <SelectItem value="deg">Degrees</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <SettingRow
        label="Thousands separators"
        hint="Group integer digits: 1,234,567.89"
      >
        <Switch
          checked={settings.general.thousandsSeparator}
          onCheckedChange={(v) => update("general", { thousandsSeparator: v })}
          aria-label="Thousands separators"
        />
      </SettingRow>
      <SettingRow
        label="Auto-save calculations to history"
        hint="Store each result in your local history."
      >
        <Switch
          checked={settings.general.autoSaveHistory}
          onCheckedChange={(v) => update("general", { autoSaveHistory: v })}
          aria-label="Auto-save calculations to history"
        />
      </SettingRow>
    </div>
  );
}
