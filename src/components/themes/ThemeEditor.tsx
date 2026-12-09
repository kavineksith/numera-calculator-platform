// src/components/themes/ThemeEditor.tsx
// Editor for creating a custom theme: colour pickers, sizing sliders, font
// selectors. Does NOT execute any imported code — only validates via the Zod
// theme schema.
//
// INT-03 fix (Link 1+2): the editor's state model used a FLAT schema that
// doesn't exist anywhere ({colors:{background, surface, buttonOperator, …},
// sizing:{radius, buttonSize:"md"}, fonts:{displayFont, buttonFont}}) — every
// save was rejected with 400 "Invalid theme", and the exported JSON could not
// be re-imported. The editor now builds the REAL themeConfigSchema shape
// ({name, description, configuration:{colors, sizing, fonts}, category}) and
// its exports round-trip through ThemeImporter.

"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import type { ThemeConfig } from "@/lib/validation/theme";
import { useConsent } from "@/hooks/useConsent";

const DEFAULT_CONFIG: ThemeConfig = {
  name: "My Theme",
  description: "Custom theme",
  category: "personal",
  isDefault: false,
  configuration: {
    colors: {
      primary: "#10b981",
      secondary: "#475569",
      background: "#0f172a",
      button: "#1e293b",
      buttonHover: "#334155",
      operator: "#10b981",
      operatorForeground: "#04130d",
      memory: "#f59e0b",
      destructive: "#ef4444",
      display: "#020617",
      displayText: "#67e8f9",
      text: "#f1f5f9",
      border: "#334155",
    },
    sizing: {
      cornerRadius: 16,
      buttonSize: 56,
      displaySize: 32,
      fontSize: 14,
      iconSize: 16,
      spacing: 8,
      blur: 0,
      transparency: 1,
      shadow: "0 4px 12px rgba(0,0,0,0.4)",
    },
    fonts: {
      fontFamily: "system-ui, sans-serif",
      fontWeight: 400,
      displayFontFamily: "ui-monospace, monospace",
    },
  },
};

const COLOR_FIELDS: { key: keyof ThemeConfig["configuration"]["colors"]; label: string }[] = [
  { key: "background", label: "Background" },
  { key: "button", label: "Surface" },
  { key: "buttonHover", label: "Button" },
  { key: "operator", label: "Operator" },
  { key: "operatorForeground", label: "Operator text" },
  { key: "secondary", label: "Function" },
  { key: "memory", label: "Memory" },
  { key: "destructive", label: "Destructive" },
  { key: "display", label: "Display" },
  { key: "displayText", label: "Display text" },
  { key: "text", label: "Text" },
  { key: "primary", label: "Accent" },
  { key: "border", label: "Border" },
];

export function ThemeEditor({ onSaved }: { onSaved?: () => void }) {
  const [config, setConfig] = useState<ThemeConfig>(DEFAULT_CONFIG);
  // v1.1.0 consent gate: saving a custom theme stores user content.
  const { allows } = useConsent();

  const setColor = (key: keyof ThemeConfig["configuration"]["colors"], value: string) =>
    setConfig((c) => ({
      ...c,
      configuration: { ...c.configuration, colors: { ...c.configuration.colors, [key]: value } },
    }));

  const setSizing = (key: keyof ThemeConfig["configuration"]["sizing"], value: number) =>
    setConfig((c) => ({
      ...c,
      configuration: {
        ...c.configuration,
        sizing: { ...c.configuration.sizing, [key]: value },
      },
    }));

  const save = async () => {
    // v1.1.0 consent gate: creating a custom theme stores user content.
    if (!allows("preferences")) {
      toast.error(
        "Storing preferences is switched off — enable it in Settings → Privacy & Security to save custom themes.",
      );
      return;
    }
    try {
      const res = await fetch("/api/themes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // INT-03: send the REAL schema shape (nested under `configuration`)
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Save failed");
        return;
      }
      toast.success(`Theme "${config.name}" saved`);
      onSaved?.();
    } catch {
      toast.error("Network error");
    }
  };

  // INT-03 (Link 2): export in the schema shape so ThemeImporter (and any
  // other client) can round-trip the file.
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${config.name.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const s = config.configuration.sizing;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs" htmlFor="theme-name">Name</Label>
          <Input
            id="theme-name"
            value={config.name}
            onChange={(e) => setConfig({ ...config, name: e.target.value })}
          />
        </div>
        <div>
          <Label className="text-xs" htmlFor="theme-desc">Description</Label>
          <Input
            id="theme-desc"
            value={config.description ?? ""}
            onChange={(e) => setConfig({ ...config, description: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label className="text-xs mb-1 block">Colours</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {COLOR_FIELDS.map((f) => (
            <div key={f.key} className="flex items-center gap-2">
              <input
                type="color"
                aria-label={f.label}
                value={/^#[0-9a-fA-F]{6}$/.test(config.configuration.colors[f.key] ?? "")
                  ? config.configuration.colors[f.key]!
                  : "#888888"}
                onChange={(e) => setColor(f.key, e.target.value)}
                className="h-8 w-8 rounded border cursor-pointer"
              />
              <span className="text-xs">{f.label}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] opacity-60 mt-1">
          Non-hex values (rgba) can be edited via the exported JSON.
        </p>
      </div>

      <div>
        <Label className="text-xs mb-1 block">Corner radius: {s.cornerRadius}px</Label>
        <Slider value={[s.cornerRadius]} min={0} max={32} step={1} onValueChange={(v) => setSizing("cornerRadius", v[0]!)} />
      </div>
      <div>
        <Label className="text-xs mb-1 block">Button size: {s.buttonSize}px</Label>
        <Slider value={[s.buttonSize]} min={24} max={96} step={2} onValueChange={(v) => setSizing("buttonSize", v[0]!)} />
      </div>
      <div>
        <Label className="text-xs mb-1 block">Blur: {s.blur}px</Label>
        <Slider value={[s.blur]} min={0} max={40} step={1} onValueChange={(v) => setSizing("blur", v[0]!)} />
      </div>
      <div>
        <Label className="text-xs mb-1 block">Transparency: {s.transparency.toFixed(2)}</Label>
        <Slider value={[s.transparency]} min={0.2} max={1} step={0.05} onValueChange={(v) => setSizing("transparency", v[0]!)} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs" htmlFor="font-family">UI font</Label>
          <Input
            id="font-family"
            value={config.configuration.fonts.fontFamily}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                configuration: {
                  ...c.configuration,
                  fonts: { ...c.configuration.fonts, fontFamily: e.target.value },
                },
              }))
            }
          />
        </div>
        <div>
          <Label className="text-xs" htmlFor="display-font">Display font</Label>
          <Input
            id="display-font"
            value={config.configuration.fonts.displayFontFamily}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                configuration: {
                  ...c.configuration,
                  fonts: { ...c.configuration.fonts, displayFontFamily: e.target.value },
                },
              }))
            }
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={() => void save()}>Save theme</Button>
        <Button variant="outline" onClick={exportJson}>Export JSON</Button>
      </div>
    </div>
  );
}
