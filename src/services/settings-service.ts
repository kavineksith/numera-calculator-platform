// src/services/settings-service.ts
// Server-only service that loads + persists the composite Settings object.
// The entire Settings object is stored as a single JSON value under the
// `settings` key in UserPreference. This matches the API contract used by
// /api/settings (GET returns the object; PUT accepts the whole object).
//
// API-20/DB-05 fix: a corrupt or partially-written stored blob used to be
// discarded wholesale (silent reset to defaults — all user preferences lost
// because one section failed validation). Stored JSON is now parsed
// section-by-section and merged over the defaults: a single bad section
// falls back to that section's defaults (with a warning logged), while the
// other sections survive.

import "server-only";
import { db } from "@/lib/db";
import {
  settingsSchema,
  DEFAULT_SETTINGS,
  ALL_SETTINGS_KEYS,
  type Settings,
} from "@/lib/validation/settings";

const SETTINGS_KEY = "settings";

export interface SettingsService {
  get(): Promise<Settings>;
  save(value: Settings): Promise<Settings>;
  reset(): Promise<{ reset: true }>;
}

export const settingsService: SettingsService = {
  async get(): Promise<Settings> {
    const row = await db.userPreference.findUnique({ where: { key: SETTINGS_KEY } });
    if (!row) return DEFAULT_SETTINGS;
    let stored: unknown;
    try {
      stored = JSON.parse(row.value);
    } catch {
      console.warn(
        "[settings] Stored settings JSON is corrupt; using defaults for every section."
      );
      return DEFAULT_SETTINGS;
    }
    if (typeof stored !== "object" || stored === null) {
      console.warn("[settings] Stored settings is not an object; using defaults.");
      return DEFAULT_SETTINGS;
    }
    // Fast path: the whole object validates — return it directly.
    const whole = settingsSchema.safeParse(stored);
    if (whole.success) return whole.data;
    // API-20: section-by-section merge so one bad section doesn't wipe the rest.
    const record = stored as Record<string, unknown>;
    const merged: Settings = { ...DEFAULT_SETTINGS };
    for (const key of ALL_SETTINGS_KEYS) {
      const section = record[key];
      if (section === undefined) continue; // keep default for missing section
      const parsed = settingsSchema.shape[key].safeParse(section);
      if (parsed.success) {
        (merged as unknown as Record<string, unknown>)[key] = parsed.data;
      } else {
        console.warn(
          `[settings] Section '${key}' failed validation and was reset to defaults.`,
          parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")
        );
      }
    }
    return merged;
  },

  async save(value: Settings): Promise<Settings> {
    const valid = settingsSchema.parse(value);
    const json = JSON.stringify(valid);
    await db.userPreference.upsert({
      where: { key: SETTINGS_KEY },
      update: { value: json },
      create: { key: SETTINGS_KEY, value: json },
    });
    return valid;
  },

  async reset(): Promise<{ reset: true }> {
    await db.userPreference.deleteMany({ where: { key: SETTINGS_KEY } });
    return { reset: true };
  },
};
