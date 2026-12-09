// src/components/settings/categories/PrivacyCategory.tsx
// v1.1.0 — rebuilt as the privacy & compliance hub:
//   1. Storage consent status + per-category switches (region-aware regime).
//   2. Honest data inventory: what is collected, where it lives, why.
//   3. Your rights under the detected regime.
//   4. Data controls: export everything (JSON) / delete everything (one click).
//   5. The existing technical security facts.
//
// The old category (single saveHistory switch + static text) is superseded;
// saveHistory remains and is now shown as part of the History & recovery
// consent story.

"use client";

import { useState } from "react";
import type { Settings } from "@/lib/validation/settings";
import { SectionTitle, SettingRow, InfoList, Separator } from "./shared";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useConsent } from "@/hooks/useConsent";
import { toast } from "sonner";
import { ShieldCheck, Download, Trash2, Cookie } from "lucide-react";

const LS_KEYS = [
  "calc.settings",
  "calc.theme",
  "calc.theme.vars",
  "calc.recovery",
  "calc.history.queue",
  "calc.background",
];

export function PrivacyCategory({
  settings,
  update,
}: {
  settings: Settings;
  update: <K extends keyof Settings>(s: K, v: Partial<Settings[K]>) => void;
}) {
  const { consent, regime, decided, allows, setChoices, reset } = useConsent();
  const [purging, setPurging] = useState(false);

  const purgeLocal = () => {
    // Never delete the consent record itself: it is the user's own choice
    // (keeping it is what stops the banner re-appearing; documented in
    // PRIVACY.md under retention).
    for (const k of LS_KEYS) {
      try {
        localStorage.removeItem(k);
      } catch {
        /* ignore */
      }
    }
  };

  const onDeleteAll = async () => {
    if (
      !window.confirm(
        "Delete ALL your data on this device?\n\nThis permanently removes: calculation history, recovery snapshots, uploaded background images (files too), custom themes and saved settings. Built-in themes stay. Your consent choice is kept. This cannot be undone.",
      )
    )
      return;
    setPurging(true);
    try {
      const res = await fetch("/api/privacy/purge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      purgeLocal();
      toast.success(
        `All data deleted (history, ${data.counts.recovery} snapshots, ${data.counts.images} images, ${data.counts.customThemes} custom themes, settings)`,
      );
      // Reload so the app comes back with defaults and re-seeded state.
      setTimeout(() => window.location.reload(), 900);
    } catch {
      toast.error("Failed to delete data");
    } finally {
      setPurging(false);
    }
  };

  const onExport = () => {
    window.open("/api/export", "_blank");
    toast.info("Export opened — it includes history and themes");
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Privacy & Security"
        description="Numera is local-first: the server binds to 127.0.0.1, makes no third-party requests, and no data ever leaves this device."
      />

      {/* ---- 1. Consent status ---- */}
      <div className="rounded-xl border p-4 space-y-4">
        <div className="flex items-start gap-3">
          <Cookie className="h-5 w-5 shrink-0 mt-0.5 opacity-80" aria-hidden />
          <div className="space-y-1">
            <div className="text-sm font-semibold">Storage consent</div>
            <p className="text-xs leading-5 opacity-80">
              Region: <span className="font-medium">{regime.name}</span> ·{" "}
              {regime.law}
            </p>
            <p className="text-xs leading-5 opacity-70">
              {decided && consent
                ? `Your choice (saved ${new Date(consent.decidedAt).toLocaleString()}): ${
                    consent.choices.preferences ? "preferences allowed" : "preferences off"
                  }, ${consent.choices.history ? "history allowed" : "history off"}, ${
                    consent.choices.backgrounds ? "backgrounds allowed" : "backgrounds off"
                  }.`
                : "No choice saved yet — the banner is showing, or storage follows your region's default."}
            </p>
          </div>
        </div>
        <Separator />
        <div className="space-y-1">
          <SettingRow
            label="Preferences"
            hint="Settings, theme choice, display options — browser + local database."
          >
            <Switch
              checked={allows("preferences")}
              onCheckedChange={(v) =>
                setChoices({
                  preferences: v,
                  history: allows("history"),
                  backgrounds: allows("backgrounds"),
                })
              }
              aria-label="Allow storing preferences"
            />
          </SettingRow>
          <SettingRow
            label="History & recovery snapshots"
            hint="Calculations you ran and crash-recovery state — local database only."
          >
            <Switch
              checked={allows("history")}
              onCheckedChange={(v) =>
                setChoices({
                  preferences: allows("preferences"),
                  history: v,
                  backgrounds: allows("backgrounds"),
                })
              }
              aria-label="Allow storing history"
            />
          </SettingRow>
          <SettingRow
            label="Background images"
            hint="Images uploaded for the page background — this machine's data folder."
          >
            <Switch
              checked={allows("backgrounds")}
              onCheckedChange={(v) =>
                setChoices({
                  preferences: allows("preferences"),
                  history: allows("history"),
                  backgrounds: v,
                })
              }
              aria-label="Allow storing background images"
            />
          </SettingRow>
          <SettingRow
            label="Save calculation history (setting)"
            hint="Classic setting: unchecking also stops new history entries."
          >
            <Switch
              checked={settings.privacy.saveHistory}
              onCheckedChange={(v) => update("privacy", { saveHistory: v })}
              aria-label="Save calculation history"
            />
          </SettingRow>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              reset();
              toast.info("Consent cleared — the banner will re-ask");
            }}
          >
            Re-ask (reset choice)
          </Button>
        </div>
      </div>

      {/* ---- 2. Data inventory ---- */}
      <div className="space-y-3">
        <div className="text-sm font-semibold">What data this app can collect</div>
        <InfoList>
          <div className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2">
            <span className="opacity-70">Expressions &amp; results</span>
            <span>
              What you type and calculate. Stored only if History consent is on.
              Location: local SQLite (this device).
            </span>
            <span className="opacity-70">Settings &amp; themes</span>
            <span>
              Your preferences and theme choice. Stored only if Preferences
              consent is on. Location: browser localStorage + local SQLite.
            </span>
            <span className="opacity-70">Recovery snapshot</span>
            <span>
              Last state (expression, mode, memory) to resume after a crash.
              Only with History consent. Location: localStorage + SQLite.
            </span>
            <span className="opacity-70">Background images</span>
            <span>
              Files you upload. Only with Backgrounds consent. Location:{" "}
              <code>~/.local/share/numera/storage/</code> on this machine.
            </span>
            <span className="opacity-70">Analytics / ads</span>
            <span className="font-medium">None. Ever. No third-party requests exist in this app.</span>
            <span className="opacity-70">Recipients</span>
            <span>None — no data is transmitted anywhere; the server binds to 127.0.0.1.</span>
            <span className="opacity-70">Retention</span>
            <span>Until you delete it (see controls below). No auto-expiry.</span>
          </div>
        </InfoList>
      </div>

      {/* ---- 3. Rights ---- */}
      <div className="space-y-3">
        <div className="text-sm font-semibold">
          Your rights ({regime.name})
        </div>
        <InfoList>
          <ul className="list-disc pl-4 space-y-1.5">
            {regime.rights.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </InfoList>
      </div>

      {/* ---- 4. Data controls ---- */}
      <div className="space-y-3">
        <div className="text-sm font-semibold">Data controls</div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={onExport}>
            <Download className="h-4 w-4" /> Export all data (JSON)
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => void onDeleteAll()}
            disabled={purging}
          >
            <Trash2 className="h-4 w-4" />
            {purging ? "Deleting…" : "Delete all my data"}
          </Button>
        </div>
        <p className="text-xs leading-5 opacity-70">
          Export downloads everything stored about you in machine-readable JSON
          (history + themes). Delete removes history, snapshots, uploaded
          images, custom themes and settings from this device — then reloads.
        </p>
      </div>

      {/* ---- 5. Technical security facts ---- */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="h-4 w-4" aria-hidden /> Technical safeguards
        </div>
        <InfoList>
          <div>
            <span className="opacity-70">Analytics:</span> none — no usage data
            is collected or sent anywhere.
          </div>
          <div>
            <span className="opacity-70">CSP:</span> default-src 'self' (with
            Next.js-required 'unsafe-inline' for scripts/styles)
          </div>
          <div>
            <span className="opacity-70">Rate limit:</span> 300 reads/min +
            120 writes/min per client on /api/* (health exempt)
          </div>
          <div>
            <span className="opacity-70">Uploads:</span> magic-byte validated,
            stored outside public/, quota-capped
          </div>
          <div>
            <span className="opacity-70">Theme import:</span> Zod-validated
            JSON only — no code execution
          </div>
          <div>
            <span className="opacity-70">Data location:</span> everything stays
            in your local SQLite database
          </div>
          <div>
            <span className="opacity-70">Full policy:</span> PRIVACY.md and
            COMPLIANCE.md ship with the app and in the source archive.
          </div>
        </InfoList>
      </div>
    </div>
  );
}
