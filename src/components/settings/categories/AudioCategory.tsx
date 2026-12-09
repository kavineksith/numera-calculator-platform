// src/components/settings/categories/AudioCategory.tsx
// UI-03/INT-02 fix: ttsLang did not exist in the schema (the real field is
// ttsLanguage); ttsVoice and ttsVolume were never exposed. All real audio
// fields are now editable and consumed by useAudio.

"use client";

import type { Settings } from "@/lib/validation/settings";
import { Field, SectionTitle, SettingRow } from "./shared";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useAudio } from "@/hooks/useAudio";

export function AudioCategory({
  settings,
  update,
}: {
  settings: Settings;
  update: <K extends keyof Settings>(s: K, v: Partial<Settings[K]>) => void;
}) {
  // voice list for the TTS voice selector
  const { voices } = useAudio(settings.audio);

  return (
    <div className="space-y-4">
      <SectionTitle title="Audio" description="Click sounds and spoken results." />
      <SettingRow label="Enable audio" hint="Master switch for all sounds.">
        <Switch
          checked={settings.audio.enabled}
          onCheckedChange={(v) => update("audio", { enabled: v })}
          aria-label="Enable audio"
        />
      </SettingRow>
      <SettingRow label="Button click sounds">
        <Switch
          checked={settings.audio.clickSounds}
          onCheckedChange={(v) => update("audio", { clickSounds: v })}
          aria-label="Button click sounds"
        />
      </SettingRow>
      <SettingRow label="Error sounds">
        <Switch
          checked={settings.audio.errorSounds}
          onCheckedChange={(v) => update("audio", { errorSounds: v })}
          aria-label="Error sounds"
        />
      </SettingRow>
      <SettingRow label="Result sounds">
        <Switch
          checked={settings.audio.resultSounds}
          onCheckedChange={(v) => update("audio", { resultSounds: v })}
          aria-label="Result sounds"
        />
      </SettingRow>
      <Field label={`Volume: ${Math.round(settings.audio.volume * 100)}%`}>
        <Slider
          value={[settings.audio.volume]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(v) => update("audio", { volume: v[0]! })}
        />
      </Field>
      <SettingRow label="Speak results (TTS)" hint="Read results aloud after evaluation.">
        <Switch
          checked={settings.audio.ttsEnabled}
          onCheckedChange={(v) => update("audio", { ttsEnabled: v })}
          aria-label="Speak results"
        />
      </SettingRow>
      <Field label="TTS voice" hint="Leave blank to use the default system voice for the language.">
        <Input
          list="tts-voices"
          value={settings.audio.ttsVoice}
          onChange={(e) => update("audio", { ttsVoice: e.target.value })}
          placeholder="System default"
        />
        <datalist id="tts-voices">
          {voices.map((v) => (
            <option key={v.name} value={v.name}>{`${v.name} (${v.lang})`}</option>
          ))}
        </datalist>
      </Field>
      <Field label="TTS language" hint="e.g. en-US, zh-CN">
        <Input
          value={settings.audio.ttsLanguage}
          onChange={(e) => update("audio", { ttsLanguage: e.target.value })}
        />
      </Field>
      <Field label={`TTS rate: ${settings.audio.ttsRate.toFixed(1)}×`}>
        <Slider
          value={[settings.audio.ttsRate]}
          min={0.5}
          max={2}
          step={0.1}
          onValueChange={(v) => update("audio", { ttsRate: v[0]! })}
        />
      </Field>
      <Field label={`TTS volume: ${Math.round(settings.audio.ttsVolume * 100)}%`}>
        <Slider
          value={[settings.audio.ttsVolume]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(v) => update("audio", { ttsVolume: v[0]! })}
        />
      </Field>
    </div>
  );
}
