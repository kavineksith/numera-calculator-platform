// src/engine/__tests__/theme-shape.test.ts
// Regression tests for the v1.0.1 theme-pipeline + client-bundle fixes.
//
// Bug 1 (blank page / "Cannot read properties of undefined (reading
//   'background')"): every theme write path stored the WHOLE theme object
//   in Theme.configuration; readers expect the {colors, sizing, fonts}
//   subtree. These tests pin the stored shape, the legacy-row unwrap, and
//   the crash-proof client mapper.
// Bug 2 (CSP console error): DEFAULT_SETTINGS was computed with zod at
//   module load in the client bundle (zod's JIT probe calls new Function(""),
//   blocked by CSP). Defaults now live in a zod-free module; this test pins
//   them to the schema defaults so the two cannot drift.

import { describe, it, expect } from "vitest";
import { toThemeDto, type ThemeRowLike } from "../../lib/theme-dto";
import { themeConfigToCssVars } from "../../lib/theme-vars";
import { DEFAULT_SETTINGS } from "../../lib/settings-defaults";
import {
  generalSettingsSchema,
  behaviorSettingsSchema,
  displaySettingsSchema,
  audioSettingsSchema,
  accessibilitySettingsSchema,
  privacySettingsSchema,
  type Settings,
} from "../../lib/validation/settings";
import {
  themeConfigSchema,
  type ThemeConfig,
} from "../../lib/validation/theme";

// A complete, schema-valid configuration (the shape ThemeEditor sends).
const VALID_CONFIGURATION = {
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
};

const VALID_THEME: ThemeConfig = {
  name: "Test Theme",
  description: "test",
  category: "personal",
  isDefault: false,
  configuration: VALID_CONFIGURATION,
};

function makeRow(configuration: string): ThemeRowLike {
  return {
    id: "row-1",
    name: "Test Theme",
    description: "test",
    isBuiltIn: false,
    isDefault: false,
    category: "personal",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    configuration,
  };
}

describe("theme persistence shape (bug 1)", () => {
  it("a row written by the FIXED writers serves configuration.colors directly", () => {
    // This is byte-for-byte what theme-service now stores:
    // JSON.stringify(valid.configuration) — the subtree only.
    const row = makeRow(JSON.stringify(VALID_THEME.configuration));
    const dto = toThemeDto(row);
    expect(dto.configuration).not.toBeNull();
    expect(dto.configuration?.colors?.background).toBe("#0f172a");
    expect(dto.configuration?.sizing?.cornerRadius).toBe(16);
    expect(dto.configuration?.fonts?.fontFamily).toBe("system-ui, sans-serif");
  });

  it("a LEGACY v1.0.0 row (whole object stored) is unwrapped, not served raw", () => {
    // v1.0.0 writers stored JSON.stringify(<whole ThemeConfig>) — the exact
    // bytes the old seedBuiltIns/create/update/importTheme produced.
    const legacy = makeRow(JSON.stringify(VALID_THEME));
    const dto = toThemeDto(legacy);
    expect(dto.configuration).not.toBeNull();
    expect(dto.configuration?.colors?.background).toBe("#0f172a");
  });

  it("a malformed configuration (no colors anywhere) is served as null, never crashes", () => {
    const dto = toThemeDto(makeRow(JSON.stringify({ palette: { bg: "#111" } })));
    expect(dto.configuration).toBeNull();
  });

  it("invalid JSON is served as null, never crashes", () => {
    expect(toThemeDto(makeRow("{not json")).configuration).toBeNull();
  });

  it("the editor payload validates against the schema the routes use", () => {
    expect(themeConfigSchema.safeParse(VALID_THEME).success).toBe(true);
  });
});

describe("client theme mapper is crash-proof (bug 1, client side)", () => {
  it("maps a full configuration", () => {
    const vars = themeConfigToCssVars(VALID_CONFIGURATION);
    expect(vars["--calc-bg"]).toBe("#0f172a");
    expect(vars["--calc-radius"]).toBe("16px");
    expect(vars["--calc-shadow"]).toBe("0 4px 12px rgba(0,0,0,0.4)");
  });

  it("survives an empty/partial configuration with schema-default fallbacks", () => {
    const vars = themeConfigToCssVars({ colors: { background: "#123456" } });
    expect(vars["--calc-bg"]).toBe("#123456");
    expect(vars["--calc-surface"]).toBe("#ffffff"); // fallback, not a throw
    expect(vars["--calc-radius"]).toBe("12px");
  });

  it("survives null/undefined/empty configuration objects", () => {
    expect(() => themeConfigToCssVars(null)).not.toThrow();
    expect(() => themeConfigToCssVars(undefined)).not.toThrow();
    expect(() => themeConfigToCssVars({})).not.toThrow();
    expect(() => themeConfigToCssVars({ colors: null as never })).not.toThrow();
    expect(themeConfigToCssVars(null)["--calc-bg"]).toBe("#f8fafc");
  });
});

describe("settings defaults stay in sync with the zod schema (bug 2)", () => {
  it("DEFAULT_SETTINGS deep-equals the per-section schema defaults", () => {
    // This is byte-for-byte how DEFAULT_SETTINGS used to be computed inside
    // the zod module (before it moved to the client-safe literals module).
    // If this test fails, the literals and the schema defaults have drifted.
    const fromSchema: Settings = {
      general: generalSettingsSchema.parse({}),
      behavior: behaviorSettingsSchema.parse({}),
      display: displaySettingsSchema.parse({}),
      audio: audioSettingsSchema.parse({}),
      accessibility: accessibilitySettingsSchema.parse({}),
      privacy: privacySettingsSchema.parse({}),
    };
    expect(DEFAULT_SETTINGS).toEqual(fromSchema);
  });

  it("the defaults module carries no zod import (client-safe)", async () => {
    // Read the module source and assert the zod import is absent — a cheap
    // guard against someone reintroducing a value import from validation/.
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(
      resolve(__dirname, "../../lib/settings-defaults.ts"),
      "utf-8",
    );
    expect(src).not.toMatch(/^\s*import\s+(?!\{[^}]*\btype\b)(?![^;]*\btype\b).*from\s+["']zod["']/m);
    expect(src).not.toMatch(/from\s+["']zod["']/);
  });
});
