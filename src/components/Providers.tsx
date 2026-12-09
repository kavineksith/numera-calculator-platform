// src/components/Providers.tsx
// Client-side providers wrapper. Keeps the root layout a server component.
//
// UI-06 fix: SettingsProvider is a single shared settings context — one fetch
// for the whole app (previously every useSettings() consumer fetched its own
// copy). It wraps CalculatorProvider so the calculator can consume settings.
//
// v1.1.0: ConsentProvider sits OUTSIDE everything — settings persistence,
// history saving and theme persistence all consult it. The ConsentBanner is
// mounted once here (not per page).

"use client";

import { SettingsProvider } from "@/hooks/useSettings";
import { CalculatorProvider } from "@/context/CalculatorContext";
import { ConsentProvider } from "@/hooks/useConsent";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { ToastHost } from "@/components/notifications/ToastHost";
import { LiveRegion } from "@/components/accessibility/LiveRegion";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ConsentProvider>
      <SettingsProvider>
        <CalculatorProvider>
          {children}
          <LiveRegion />
          <ToastHost />
          <ConsentBanner />
        </CalculatorProvider>
      </SettingsProvider>
    </ConsentProvider>
  );
}
