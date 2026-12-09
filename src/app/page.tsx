// src/app/page.tsx
// Single-page calculator application. All calculator UI lives here (modes are
// switched via tabs inside <Calculator />). Header provides access to history,
// settings, themes; a sticky footer credits the stack.

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Calculator } from "@/components/calculator/Calculator";
import { History, Settings, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CategoryId } from "@/components/settings/SettingsDialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SettingsDialog } from "@/components/settings/SettingsDialog";
import { ThemePicker } from "@/components/themes/ThemePicker";
import { HistoryPanel } from "@/components/history/HistoryPanel";

export default function Home() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const [settingsTab, setSettingsTab] = useState<CategoryId>("general");

  // v1.1.0: the consent banner's "Learn more" (and any future deep link)
  // opens the settings dialog straight onto the Privacy & Security tab.
  useEffect(() => {
    const open = (e: Event) => {
      const tab = (e as CustomEvent<{ tab?: CategoryId }>).detail?.tab;
      setSettingsTab(tab ?? "privacy");
      setSettingsOpen(true);
    };
    window.addEventListener("numera:open-settings", open);
    return () => window.removeEventListener("numera:open-settings", open);
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  // Register the service worker (offline shell caching).
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW registration is best-effort; ignore failures.
      });
    }
  }, []);

  // Background image feature: apply the selected upload as the page
  // background (the old UI let you upload and "activate" images, but nothing
  // ever displayed them — a dead feature surface per the audit).
  const backgroundId = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      return () => window.removeEventListener("storage", onChange);
    },
    () => localStorage.getItem("calc.background"),
    () => null,
  );

  return (
    <div
      className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/30"
      style={
        backgroundId
          ? {
              backgroundImage: `linear-gradient(to bottom, rgba(var(--background-rgb, 255,255,255), 0.88), rgba(var(--background-rgb, 255,255,255), 0.94)), url(/api/images/${backgroundId})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              // PERF fix (v1.1.0): background-attachment:fixed forces the
              // browser to re-raster the whole viewport on every scroll
              // frame (notorious jank source, worst on software rendering).
              // The image now scrolls with the page like a normal background.
            }
          : undefined
      }
    >
      {/* PERF fix (v1.1.0): header is now solid — the old backdrop-blur forced
          a blur pass on every scroll repaint under software rendering. */}
      <header className="calc-page-header sticky top-0 z-30 border-b bg-background/95">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          <Image
            src="/numera-icon-64.png"
            alt=""
            width={26}
            height={26}
            priority
            className="rounded-[5px] shrink-0"
          />
          <h1 className="flex-1 text-base font-semibold tracking-tight">
            Numera Calculator
          </h1>
          <span
            className="hidden sm:inline-flex items-center gap-1 text-xs rounded-full border px-2 py-0.5"
            aria-label={online ? "Online" : "Offline"}
          >
            {online ? <Wifi className="h-3 w-3 text-emerald-600" /> : <WifiOff className="h-3 w-3 text-rose-500" />}
            {online ? "Online" : "Offline"}
          </span>
          <ThemePicker />
          <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" aria-label="Open history">
                <History className="h-4 w-4" />
                <span className="hidden sm:inline">History</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-md p-0">
              <SheetHeader className="border-b px-3 py-2">
                <SheetTitle className="text-sm">History</SheetTitle>
              </SheetHeader>
              <HistoryPanel onClose={() => setHistoryOpen(false)} />
            </SheetContent>
          </Sheet>
          <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)} aria-label="Open settings">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Settings</span>
          </Button>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 sm:py-10 flex items-start justify-center">
        <Calculator />
      </main>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        initialTab={settingsTab}
      />

      <footer className="calc-page-footer mt-auto border-t bg-background/80">
        <div className="mx-auto max-w-5xl px-4 py-3 text-center text-xs opacity-70">
          Numera · Professional Multi-Mode Calculator · Next.js 16 · TypeScript · Pure-TS math engine ·{" "}
          {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
