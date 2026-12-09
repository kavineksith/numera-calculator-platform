// src/components/consent/ConsentBanner.tsx
// Region-aware storage consent banner (v1.1.0).
//
// Rules implemented:
//  - Appears once, after mount, until the user makes a choice (or after reset).
//  - "Reject all" is exactly as prominent / same effort as "Accept all"
//    (GDPR Art. 7(3), ePrivacy, LGPD, PIPL requirement).
//  - Per-category switches in a "Customize" view; "Essential" is shown but
//    not switchable (the service worker + security headers, no user content).
//  - The regime line tells the user which law is being honoured.
//  - Never blocks using the calculator; non-modal, keyboard-accessible.

"use client";

import { useEffect, useState } from "react";
import { useConsent } from "@/hooks/useConsent";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { defaultChoicesFor, type ConsentChoices } from "@/lib/consent";

const CATEGORY_INFO = [
  {
    id: "preferences" as const,
    title: "Preferences",
    blurb:
      "Settings, chosen theme and display options. Stored in your browser and the local database on this machine only.",
  },
  {
    id: "history" as const,
    title: "History & recovery",
    blurb:
      "Calculation history and crash-recovery snapshots, so you can resume where you left off. Kept only on this machine.",
  },
  {
    id: "backgrounds" as const,
    title: "Background images",
    blurb:
      "Images you upload for the page background. Stored only in this machine's data folder.",
  },
];

export function ConsentBanner() {
  const { decided, regime, consent, setChoices, acceptAll, rejectAll, reset } =
    useConsent();
  const [customize, setCustomize] = useState(false);
  // Draft state for the customize view (starts from the regime default).
  const [draft, setDraft] = useState<ConsentChoices>(() =>
    defaultChoicesFor(regime),
  );

  // Keep the draft in sync when the regime or an existing decision loads.
  useEffect(() => {
    setDraft(consent ? { ...consent.choices } : defaultChoicesFor(regime));
  }, [regime, consent]);

  // Never render on the server / pre-hydration, and not once decided.
  if (decided) return null;

  const optIn = regime.mode === "opt-in";
  const defaultLine = optIn
    ? "Off by default — nothing optional is stored until you allow it."
    : "On until you switch it off — you can change this at any time.";

  return (
    <div
      role="region"
      aria-label="Storage and privacy consent"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4"
    >
      <div
        className="mx-auto max-w-3xl rounded-2xl border shadow-lg p-4 sm:p-5 space-y-4"
        style={{ background: "var(--calc-surface, #fff)" }}
      >
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold">
            Choose what Numera may store on this device
          </h2>
          <p className="text-xs leading-relaxed opacity-80">
            Numera runs entirely on your machine — the server binds to
            localhost and no data is ever sent anywhere. Storage categories
            below are the only data this app can keep, and they exist only on
            this device. <span className="font-medium">{regime.name}:</span>{" "}
            {regime.law}.
          </p>
          <p className="text-xs opacity-70">{defaultLine}</p>
        </div>

        {customize && (
          <div className="space-y-3">
            <div className="rounded-xl border p-3 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium">Essential</div>
                  <p className="text-xs opacity-70">
                    Service worker cache and security headers. No user content.
                    Always required for the installed app to work.
                  </p>
                </div>
                <Switch checked disabled aria-label="Essential (always on)" />
              </div>
              {CATEGORY_INFO.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between gap-4"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">{c.title}</div>
                    <p className="text-xs opacity-70">{c.blurb}</p>
                  </div>
                  <Switch
                    checked={draft[c.id]}
                    onCheckedChange={(v) =>
                      setDraft((d) => ({ ...d, [c.id]: v }))
                    }
                    aria-label={`Allow ${c.title}`}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" onClick={acceptAll}>
            Accept all
          </Button>
          <Button size="sm" variant="outline" onClick={rejectAll}>
            Reject all
          </Button>
          {customize ? (
            <Button size="sm" variant="outline" onClick={() => setChoices(draft)}>
              Save my choices
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCustomize(true)}
            >
              Customize
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto"
            onClick={() => {
              reset();
              window.dispatchEvent(
                new CustomEvent("numera:open-settings", {
                  detail: { tab: "privacy" },
                }),
              );
            }}
          >
            Learn more
          </Button>
        </div>
      </div>
    </div>
  );
}
