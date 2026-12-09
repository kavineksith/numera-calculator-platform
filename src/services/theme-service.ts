// src/services/theme-service.ts
// Server-only service for theme CRUD + built-in seeding.
//
// Single source of truth for built-in themes (CFG-05 fix): the definitions
// live HERE and only here. The rendering side (useThemes) applies every
// theme — built-in or custom — from the DB configuration via CSS variables,
// so the CSS file no longer carries a second, drifting copy of the values.
//
// API-13 fix: built-in themes are now fully protected:
//   - seeding only CREATES missing built-ins (never force-updates existing
//     rows, so user edits are not silently reverted and renames cannot
//     create duplicates),
//   - update() rejects built-in rows,
//   - importTheme with overwrite=true can no longer hijack a built-in.
// API-14 fix: the import-overwrite path clears other isDefault rows.
// API-18 fix: list/get/create/update/export return `configuration` as a
// PARSED object, not a JSON string clients must hand-parse.

import "server-only";
import {
  themeConfigSchema,
  type ThemeConfig,
} from "@/lib/validation/theme";
import { toThemeDto, type ThemeDto } from "@/lib/theme-dto";
import {
  listThemes,
  getThemeById,
  getThemeByName,
  countThemes,
  createTheme,
  updateTheme,
  deleteTheme,
  type ThemeRow,
} from "@/repositories/theme-repo";

export type { ThemeRow };
export type { ThemeDto };
export { toThemeDto };

/** Typed service errors so routes can map them to proper status codes. */
export class ThemeServiceError extends Error {
  constructor(
    readonly code: "not_found" | "built_in" | "conflict" | "invalid",
    message: string,
  ) {
    super(message);
    this.name = "ThemeServiceError";
  }
}

/** Client-facing theme DTO — see src/lib/theme-dto.ts (pure, unit-tested). */

const BUILT_IN_THEMES: Array<{
  name: string;
  description: string;
  category: string;
  isDefault: boolean;
  configuration: ThemeConfig["configuration"];
}> = [
  // CFG-05 fix: these values are THE single source of truth for the built-in
  // themes. They replicate exactly what themes.css used to hardcode (the
  // rendered look), and the client applies them as CSS variables at runtime —
  // the same mechanism used for custom themes. No other copy exists.
  {
    name: "Light",
    description: "Clean light theme",
    category: "official",
    isDefault: true,
    configuration: {
      colors: {
        primary: "#10b981",
        secondary: "#e2e8f0",
        background: "#f8fafc",
        button: "#ffffff",
        buttonHover: "#f1f5f9",
        operator: "#10b981",
        operatorForeground: "#ffffff",
        memory: "#f59e0b",
        destructive: "#ef4444",
        display: "#0f172a",
        displayText: "#e2e8f0",
        text: "#0f172a",
        border: "#e2e8f0",
      },
      sizing: { cornerRadius: 16, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 0, transparency: 1, shadow: "0 4px 12px rgba(0,0,0,0.08)" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "Dark",
    description: "Dark theme for low-light use",
    category: "official",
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
      sizing: { cornerRadius: 16, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 0, transparency: 1, shadow: "0 4px 12px rgba(0,0,0,0.4)" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "Midnight",
    description: "Deep midnight blue tones",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#14b8a6",
        secondary: "#334155",
        background: "#020617",
        button: "#0f172a",
        buttonHover: "#1e293b",
        operator: "#14b8a6",
        operatorForeground: "#03201d",
        memory: "#f59e0b",
        destructive: "#f43f5e",
        display: "#020617",
        displayText: "#67e8f9",
        text: "#e2e8f0",
        border: "#1e293b",
      },
      sizing: { cornerRadius: 16, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 6, transparency: 0.95, shadow: "0 6px 20px rgba(2,6,23,0.5)" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "OLED Black",
    description: "True black for OLED displays",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#22c55e",
        secondary: "#262626",
        background: "#000000",
        button: "#0a0a0a",
        buttonHover: "#1a1a1a",
        operator: "#22c55e",
        operatorForeground: "#021c0a",
        memory: "#eab308",
        destructive: "#ef4444",
        display: "#000000",
        displayText: "#22c55e",
        text: "#fafafa",
        border: "#262626",
      },
      sizing: { cornerRadius: 12, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 0, transparency: 1, shadow: "none" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "Classic Calculator",
    description: "Vintage calculator aesthetic",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#e07b00",
        secondary: "#c4b89a",
        background: "#d6c9a8",
        button: "#e6dcc0",
        buttonHover: "#e6dcc0",
        operator: "#e07b00",
        operatorForeground: "#1a1a1a",
        memory: "#8b7355",
        destructive: "#a83232",
        display: "#1a1a1a",
        displayText: "#76e07b",
        text: "#1a1a1a",
        border: "#a8977a",
      },
      sizing: { cornerRadius: 8, buttonSize: 56, displaySize: 28, fontSize: 14, iconSize: 16, spacing: 4, blur: 0, transparency: 1, shadow: "0 2px 4px rgba(0,0,0,0.3)" },
      fonts: { fontFamily: "'Courier New', monospace", fontWeight: 700, displayFontFamily: "'Courier New', monospace" },
    },
  },
  {
    name: "Modern Glass",
    description: "Frosted glass effect",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#10b981",
        secondary: "#64748b",
        background: "#1e293b",
        button: "#334155",
        buttonHover: "#475569",
        operator: "#10b981",
        operatorForeground: "#ffffff",
        memory: "#f59e0b",
        destructive: "#ef4444",
        display: "#0f172a",
        displayText: "#f1f5f9",
        text: "#f8fafc",
        border: "#475569",
      },
      sizing: { cornerRadius: 20, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 16, transparency: 0.7, shadow: "0 8px 32px rgba(2,6,23,0.3)" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "Liquid Glass",
    description: "Liquid glass with strong blur",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#a855f7",
        secondary: "#5b3bb3",
        background: "#1a103d",
        button: "#2d1b69",
        buttonHover: "#3b2480",
        operator: "#a855f7",
        operatorForeground: "#1a0a2e",
        memory: "#f59e0b",
        destructive: "#f43f5e",
        display: "#1a0a2e",
        displayText: "#e9d5ff",
        text: "#f3e8ff",
        border: "#5b3bb3",
      },
      sizing: { cornerRadius: 24, buttonSize: 60, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 24, transparency: 0.6, shadow: "0 12px 40px rgba(26,16,61,0.5)" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "Transparent",
    description: "Minimal transparent theme",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#10b981",
        secondary: "rgba(71,85,105,0.5)",
        background: "rgba(15,23,42,0.4)",
        button: "rgba(30,41,59,0.5)",
        buttonHover: "rgba(51,65,85,0.5)",
        operator: "#10b981",
        operatorForeground: "#ffffff",
        memory: "#f59e0b",
        destructive: "#ef4444",
        display: "rgba(2,6,23,0.7)",
        displayText: "#f8fafc",
        text: "#f8fafc",
        border: "rgba(71,85,105,0.5)",
      },
      sizing: { cornerRadius: 16, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 8, blur: 8, transparency: 0.4, shadow: "0 4px 12px rgba(0,0,0,0.2)" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "Minimal",
    description: "Stripped-down minimal design",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#171717",
        secondary: "#e5e5e5",
        background: "#fafafa",
        button: "#ffffff",
        buttonHover: "#f5f5f5",
        operator: "#171717",
        operatorForeground: "#ffffff",
        memory: "#a3a3a3",
        destructive: "#dc2626",
        display: "#0a0a0a",
        displayText: "#fafafa",
        text: "#171717",
        border: "#e5e5e5",
      },
      sizing: { cornerRadius: 12, buttonSize: 56, displaySize: 32, fontSize: 14, iconSize: 16, spacing: 6, blur: 0, transparency: 1, shadow: "none" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 400, displayFontFamily: "ui-monospace, monospace" },
    },
  },
  {
    name: "High Contrast",
    description: "Maximum contrast for accessibility",
    category: "official",
    isDefault: false,
    configuration: {
      colors: {
        primary: "#ffff00",
        secondary: "#ffffff",
        background: "#000000",
        button: "#000000",
        buttonHover: "#1a1a1a",
        operator: "#ffff00",
        operatorForeground: "#000000",
        memory: "#00ffff",
        destructive: "#ff0000",
        display: "#000000",
        displayText: "#ffffff",
        text: "#ffffff",
        border: "#ffffff",
      },
      sizing: { cornerRadius: 6, buttonSize: 60, displaySize: 34, fontSize: 16, iconSize: 18, spacing: 8, blur: 0, transparency: 1, shadow: "none" },
      fonts: { fontFamily: "system-ui, sans-serif", fontWeight: 700, displayFontFamily: "ui-monospace, monospace" },
    },
  },
];

export interface ThemeService {
  /** Seed built-ins once (creates only — never mutates existing rows). */
  seedBuiltIns(): Promise<void>;
  /** Cheap guard used by routes: seed only when the table is empty. */
  ensureSeeded(): Promise<void>;
  list(): Promise<ThemeDto[]>;
  get(id: string): Promise<ThemeDto | null>;
  create(config: ThemeConfig): Promise<ThemeDto>;
  update(id: string, config: ThemeConfig): Promise<ThemeDto>;
  delete(id: string): Promise<{ deleted: string }>;
  importTheme(payload: unknown, overwrite: boolean): Promise<ThemeDto>;
  exportAll(): Promise<ThemeDto[]>;
}

export const themeService: ThemeService = {
  async seedBuiltIns() {
    // API-13 fix: ONLY create missing built-ins. The old implementation
    // force-updated every built-in on every GET — silently reverting user
    // edits and re-creating renamed originals (duplicate rows over time).
    for (const t of BUILT_IN_THEMES) {
      const existing = await getThemeByName(t.name);
      if (existing) continue;
      // BUGFIX (theme crash): store ONLY the {colors, sizing, fonts} subtree.
      // The previous JSON.stringify(config) persisted the whole theme object
      // ({name, description, …, configuration}) — the client reads
      // configuration.colors and crashed with "Cannot read properties of
      // undefined (reading 'background')" on every theme application.
      await createTheme({
        name: t.name,
        description: t.description,
        configuration: JSON.stringify(t.configuration),
        isDefault: t.isDefault,
        isBuiltIn: true,
        category: t.category,
      });
    }
  },

  async ensureSeeded() {
    const count = await countThemes();
    if (count === 0) await this.seedBuiltIns();
  },

  async list() {
    return (await listThemes()).map(toThemeDto);
  },

  async get(id) {
    const row = await getThemeById(id);
    return row ? toThemeDto(row) : null;
  },

  async create(config: ThemeConfig) {
    const valid = themeConfigSchema.parse(config);
    const existing = await getThemeByName(valid.name);
    if (existing) {
      throw new ThemeServiceError(
        "conflict",
        `A theme named '${valid.name}' already exists`,
      );
    }
    const row = await createTheme({
      name: valid.name,
      description: valid.description ?? null,
      // BUGFIX (theme crash): persist the configuration subtree only.
      configuration: JSON.stringify(valid.configuration),
      isDefault: valid.isDefault,
      isBuiltIn: false,
      category: valid.category,
    });
    return toThemeDto(row);
  },

  async update(id, config: ThemeConfig) {
    const valid = themeConfigSchema.parse(config);
    const existing = await getThemeById(id);
    if (!existing) {
      throw new ThemeServiceError("not_found", "Theme not found");
    }
    // API-13 fix: built-in themes are immutable.
    if (existing.isBuiltIn) {
      throw new ThemeServiceError(
        "built_in",
        "Built-in themes cannot be edited",
      );
    }
    if (valid.name !== existing.name) {
      const nameClash = await getThemeByName(valid.name);
      if (nameClash) {
        throw new ThemeServiceError(
          "conflict",
          `A theme named '${valid.name}' already exists`,
        );
      }
    }
    const row = await updateTheme(id, {
      name: valid.name,
      description: valid.description ?? null,
      // BUGFIX (theme crash): persist the configuration subtree only.
      configuration: JSON.stringify(valid.configuration),
      isDefault: valid.isDefault,
      category: valid.category,
    });
    if (!row) throw new ThemeServiceError("not_found", "Theme not found");
    return toThemeDto(row);
  },

  async delete(id) {
    const existing = await getThemeById(id);
    if (!existing) {
      throw new ThemeServiceError("not_found", "Theme not found");
    }
    if (existing.isBuiltIn) {
      throw new ThemeServiceError("built_in", "Built-in themes cannot be deleted");
    }
    await deleteTheme(id);
    return { deleted: id };
  },

  async importTheme(payload, overwrite) {
    const parsed = themeConfigSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ThemeServiceError(
        "invalid",
        `Invalid theme configuration: ${parsed.error.issues
          .map((i) => i.message)
          .join("; ")}`,
      );
    }
    const valid = parsed.data;
    const existing = await getThemeByName(valid.name);
    if (existing && !overwrite) {
      throw new ThemeServiceError(
        "conflict",
        `A theme named '${valid.name}' already exists. Set overwrite=true to replace.`,
      );
    }
    if (existing) {
      // API-13 fix: overwrite must not be able to hijack a built-in theme
      // (verified previously: importing a theme named "Dark" with
      // overwrite=true REPLACED the built-in Dark).
      if (existing.isBuiltIn) {
        throw new ThemeServiceError(
          "built_in",
          `Cannot overwrite the built-in theme '${valid.name}'`,
        );
      }
      // API-14 fix: clear other defaults on the update path (create/update
      // already did this; the import path didn't — two defaults could coexist).
      const row = await updateTheme(existing.id, {
        description: valid.description ?? null,
        // BUGFIX (theme crash): persist the configuration subtree only.
        configuration: JSON.stringify(valid.configuration),
        isDefault: valid.isDefault,
        category: valid.category,
      });
      if (!row) throw new ThemeServiceError("not_found", "Theme not found");
      return toThemeDto(row);
    }
    const row = await createTheme({
      name: valid.name,
      description: valid.description ?? null,
      // BUGFIX (theme crash): persist the configuration subtree only.
      configuration: JSON.stringify(valid.configuration),
      isDefault: valid.isDefault,
      isBuiltIn: false,
      category: valid.category,
    });
    return toThemeDto(row);
  },

  async exportAll() {
    return this.list();
  },
};
