// src/engine/__tests__/api-contracts.test.ts
// TST-04 fix: contract tests at the client↔server seams. The four severed
// integration chains of the audit (recovery INT-01, themes INT-03,
// import/export INT-04, settings INT-02) were all payload-shape mismatches
// between what the client sends and what the server schema accepts. These
// tests pin the EXACT payloads each client sends against the EXACT schemas
// each route validates with — no live server needed (pure schema checks), so
// they run in the normal vitest suite.

import { describe, it, expect } from "vitest";
import { snapshotPayloadSchema } from "../../services/recovery-service";
import { themeConfigSchema } from "../../lib/validation/theme";
import {
  evaluateRequestSchema,
  createHistoryEntrySchema,
} from "../../lib/validation/expression";
import { settingsSchema as fullSettingsSchema, DEFAULT_SETTINGS } from "../../lib/validation/settings";

describe("INT-01 contract — CalculatorContext recovery payload vs snapshotPayloadSchema", () => {
  it("the exact payload the client POSTs validates against the server schema", () => {
    // This is byte-for-byte the payload built in CalculatorContext.tsx
    const clientPayload = {
      expression: "2+2",
      result: "4",
      mode: "standard",
      angleUnit: "rad",
      memory: { M: "42" },
      version: 1,
      updatedAt: new Date().toISOString(),
    };
    const parsed = snapshotPayloadSchema.safeParse(clientPayload);
    expect(parsed.success).toBe(true);
  });

  it("the OLD (broken) client shape — memory as number — is rejected", () => {
    const brokenLegacyPayload = {
      expression: "2+2",
      result: "4",
      mode: "standard",
      angleUnit: "rad",
      memory: 42, // ← the original bug
      lastOperator: null,
      ts: 1733640000000,
    };
    expect(snapshotPayloadSchema.safeParse(brokenLegacyPayload).success).toBe(false);
  });
});

describe("INT-03 contract — ThemeEditor payload vs themeConfigSchema", () => {
  it("the exact payload the editor POSTs validates against the server schema", () => {
    // Byte-for-byte the DEFAULT_CONFIG shape from ThemeEditor.tsx
    const editorPayload = {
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
    expect(themeConfigSchema.safeParse(editorPayload).success).toBe(true);
  });

  it("the OLD (broken) flat editor shape is rejected", () => {
    const brokenLegacyShape = {
      name: "My Theme",
      description: "Custom theme",
      colors: { background: "#0f172a", surface: "#1e293b", buttonOperator: "#10b981" },
      sizing: { radius: 16, buttonSize: "md" },
      fonts: { displayFont: "ui-monospace" },
    };
    expect(themeConfigSchema.safeParse(brokenLegacyShape).success).toBe(false);
  });

  it("editor exports re-import (round-trip)", () => {
    // An export from ThemeEditor is the same object it would POST — the
    // importer posts it to /api/themes/import, which validates the same schema.
    const exported = {
      name: "Round Trip",
      description: "",
      category: "personal",
      isDefault: false,
      configuration: {
        colors: {
          primary: "#123456", secondary: "#123456", background: "#123456",
          button: "#123456", operator: "#123456", display: "#123456",
          displayText: "#123456", text: "#123456", border: "#123456",
        },
        sizing: { cornerRadius: 12 },
        fonts: {},
      },
    };
    expect(themeConfigSchema.safeParse(exported).success).toBe(true);
  });
});

describe("INT-02 contract — every settings control binds a real schema field", () => {
  it("every field the settings UI writes exists in the schema", () => {
    // The full object the SettingsDialog saves (all sections, all fields the
    // UI exposes post-fix). If a category component referenced a field that
    // does not exist, Zod would strip it here and the test fails.
    const uiSettings = {
      general: { angleUnit: "deg", defaultMode: "scientific", thousandsSeparator: true, autoSaveHistory: true },
      behavior: { repeatedEquals: true, implicitMultiplication: true, roundingMode: "ROUND_HALF_UP", displayPrecision: 12 },
      display: { appearance: "modern-digital", showExpressionLine: true, showPreviousResult: false, showTimestamp: true, sciNotation: "auto" },
      audio: { enabled: true, volume: 0.5, clickSounds: true, errorSounds: true, resultSounds: false, ttsEnabled: true, ttsVoice: "", ttsRate: 1, ttsVolume: 1, ttsLanguage: "en-US" },
      accessibility: { reducedMotion: false, highContrast: false, largeText: false, announceResults: true },
      privacy: { saveHistory: true, shareUsageAnalytics: false },
    };
    const parsed = fullSettingsSchema.parse(uiSettings);
    // nothing stripped: every UI field round-trips
    expect(parsed).toEqual(uiSettings);
  });

  it("audio settings shape matches useAudio's AudioSettings (UI-03)", () => {
    const audio = DEFAULT_SETTINGS.audio;
    expect(Object.keys(audio).sort()).toEqual(
      [
        "clickSounds", "enabled", "errorSounds", "resultSounds",
        "ttsEnabled", "ttsLanguage", "ttsRate", "ttsVoice", "ttsVolume", "volume",
      ].sort(),
    );
    // the old broken interface expected ttsLang, which never existed
    expect("ttsLang" in audio).toBe(false);
  });
});

describe("INT-04 contract — import/export payload shapes", () => {
  it("POST /api/history validates what the calculator sends on evaluate", () => {
    // CalculatorContext.saveToHistory body
    const body = { expression: "2+2", mode: "standard", angleUnit: "rad" };
    const parsed = evaluateRequestSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.mode).toBe("standard");
  });

  it("PUT /api/history bulk-import entries validate (export-file entries)", () => {
    // Entries mapped in ImportExportCategory from an export file — note the
    // `error: null` from DB rows must be mapped to undefined (the schema
    // accepts string|undefined, not null).
    const entry = {
      expression: "5*5",
      result: "25",
      mode: "standard" as const,
      angleUnit: "rad" as const,
      error: undefined,
    };
    expect(createHistoryEntrySchema.safeParse(entry).success).toBe(true);
    // …and the raw export row shape (error: null) is what gets mapped FROM:
    const exportRow = { expression: "5*5", result: "25", mode: "standard", angleUnit: "rad", error: null };
    const mapped = { ...exportRow, error: exportRow.error ?? undefined };
    expect(createHistoryEntrySchema.safeParse(mapped).success).toBe(true);
  });

  it("API-02: garbage mode values are rejected by the request schema", () => {
    expect(
      evaluateRequestSchema.safeParse({
        expression: "2+2",
        mode: "EVIL-MODE-<b>x</b>",
      }).success,
    ).toBe(false);
  });

  it("API-06: shift operators pass the expression charset", () => {
    expect(
      evaluateRequestSchema.safeParse({ expression: "1<<2" }).success,
    ).toBe(true);
    expect(
      evaluateRequestSchema.safeParse({ expression: "10>>1" }).success,
    ).toBe(true);
  });
});
