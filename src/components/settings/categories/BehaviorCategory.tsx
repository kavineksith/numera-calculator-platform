// src/components/settings/categories/BehaviorCategory.tsx
// INT-02 fix: the old controls (autoEvaluate, historyEnabled, confirmClear)
// referenced non-existent schema fields and never persisted. The real
// behavior fields (repeatedEquals, implicitMultiplication, roundingMode,
// displayPrecision) are now exposed AND consumed by the calculator.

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

export function BehaviorCategory({
  settings,
  update,
}: {
  settings: Settings;
  update: <K extends keyof Settings>(s: K, v: Partial<Settings[K]>) => void;
}) {
  return (
    <div className="space-y-4">
      <SectionTitle title="Calculator Behavior" description="How the calculator reacts to input." />
      <SettingRow
        label="Repeat equals"
        hint='Pressing "=" again re-applies the last operation (5+3 = 8, = 11, …).'
      >
        <Switch
          checked={settings.behavior.repeatedEquals}
          onCheckedChange={(v) => update("behavior", { repeatedEquals: v })}
          aria-label="Repeat equals"
        />
      </SettingRow>
      <SettingRow
        label="Implicit multiplication"
        hint='Allow "2 3", "2pi" and "2(3+1)" as multiplication.'
      >
        <Switch
          checked={settings.behavior.implicitMultiplication}
          onCheckedChange={(v) => update("behavior", { implicitMultiplication: v })}
          aria-label="Implicit multiplication"
        />
      </SettingRow>
      <Field label="Rounding mode" hint="Applied to display rounding.">
        <Select
          value={settings.behavior.roundingMode}
          onValueChange={(v) => update("behavior", { roundingMode: v as Settings["behavior"]["roundingMode"] })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ROUND_HALF_UP">Half up (0.5 → 1)</SelectItem>
            <SelectItem value="ROUND_HALF_EVEN">Half to even (bankers)</SelectItem>
            <SelectItem value="ROUND_DOWN">Truncate toward zero</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="Display precision" hint="Significant digits shown (1–20).">
        <Select
          value={String(settings.behavior.displayPrecision)}
          onValueChange={(v) => update("behavior", { displayPrecision: Number(v) })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {[6, 8, 10, 12, 15, 18, 20].map((n) => (
              <SelectItem key={n} value={String(n)}>{n}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
