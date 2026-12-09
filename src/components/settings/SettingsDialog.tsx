// src/components/settings/SettingsDialog.tsx
// Main settings modal with sidebar tabs. Persists to UserPreference via
// /api/settings. Includes Save / Reset / Reset-all.

"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSettings } from "@/hooks/useSettings";
import { GeneralCategory } from "./categories/GeneralCategory";
import { DisplayCategory } from "./categories/DisplayCategory";
import { AudioCategory } from "./categories/AudioCategory";
import { AccessibilityCategory } from "./categories/AccessibilityCategory";
import { ThemesCategory } from "./categories/ThemesCategory";
import { HistoryCategory } from "./categories/HistoryCategory";
import { DataRecoveryCategory } from "./categories/DataRecoveryCategory";
import { BackgroundImagesCategory } from "./categories/BackgroundImagesCategory";
import { AboutCategory } from "./categories/AboutCategory";
import { BehaviorCategory } from "./categories/BehaviorCategory";
import { KeyboardShortcutsCategory } from "./categories/KeyboardShortcutsCategory";
import { PrivacyCategory } from "./categories/PrivacyCategory";
import { ImportExportCategory } from "./categories/ImportExportCategory";
import { toast } from "sonner";
import { Settings as SettingsIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type CategoryId =
  | "general"
  | "behavior"
  | "display"
  | "themes"
  | "backgrounds"
  | "audio"
  | "accessibility"
  | "history"
  | "recovery"
  | "shortcuts"
  | "privacy"
  | "importexport"
  | "about";

// UI-04 fix: "Calculator Modes" and "Appearance" removed — they rendered the
// exact same components as "General" and "Display" (2 of 15 tabs were
// duplicates).
const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "general", label: "General" },
  { id: "behavior", label: "Calculator Behavior" },
  { id: "display", label: "Display" },
  { id: "themes", label: "Themes" },
  { id: "backgrounds", label: "Background Images" },
  { id: "audio", label: "Audio" },
  { id: "accessibility", label: "Accessibility" },
  { id: "history", label: "History" },
  { id: "recovery", label: "Data Recovery" },
  { id: "shortcuts", label: "Keyboard Shortcuts" },
  { id: "privacy", label: "Privacy & Security" },
  { id: "importexport", label: "Import & Export" },
  { id: "about", label: "About" },
];

export function SettingsDialog({
  open,
  onOpenChange,
  initialTab = "general",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** v1.1.0: deep-link support (consent banner "Learn more" opens privacy). */
  initialTab?: CategoryId;
}) {
  const { settings, dirty, save, reset, update } = useSettings();
  const [active, setActive] = useState<CategoryId>(initialTab);

  // Follow deep-link changes while the dialog is closed.
  useEffect(() => {
    if (!open) setActive(initialTab);
  }, [initialTab, open]);

  const onSave = async () => {
    await save(settings);
    toast.success("Settings saved");
    onOpenChange(false);
  };

  const onResetAll = async () => {
    await reset();
    toast.success("Settings reset to defaults");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* v1.2.0 UX fixes: single close button (the header X — the built-in
          Radix one is disabled via showCloseButton={false}; previously BOTH
          rendered, giving two "close" affordances), and a responsive width —
          compact on phones, progressively wider on large screens (the old
          fixed max-w-3xl actually collapsed to max-w-lg at >=sm because the
          base DialogContent keeps its own sm:max-w-lg). */}
      <DialogContent
        showCloseButton={false}
        className="max-w-[calc(100vw-1.5rem)] sm:max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl h-[85vh] p-0 gap-0 overflow-hidden"
      >
        <DialogHeader className="px-5 py-4 border-b flex-row items-center justify-between space-y-0">
          <DialogTitle className="flex items-center gap-2 text-base">
            <SettingsIcon className="h-4 w-4" /> Settings
            {dirty && (
              <span className="text-[10px] uppercase tracking-wider bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                unsaved
              </span>
            )}
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onOpenChange(false)}
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Sidebar — v1.2.0 responsive: a horizontally scrollable chip bar
              on phones (the old fixed 12rem column starved the content pane),
              a vertical sidebar from md up. */}
          <nav
            aria-label="Settings categories"
            className="shrink-0 flex gap-1 overflow-x-auto border-b py-2 px-2 md:w-52 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-b-0 md:border-r"
          >
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setActive(c.id)}
                className={cn(
                  "shrink-0 whitespace-nowrap px-3 py-2.5 text-sm leading-5 rounded-md transition-colors duration-75",
                  "md:w-full md:text-left md:whitespace-normal md:my-0.5",
                  active === c.id
                    ? "bg-accent text-accent-foreground font-medium"
                    : "hover:bg-accent/50",
                )}
              >
                {c.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <ScrollArea className="flex-1">
            {/* v1.1.0 spacing overhaul: p-5/sm:p-6 + space-y-6 (was p-4/space-y-4). */}
            <div className="p-5 sm:p-6 space-y-6">
              {active === "general" && (
                <GeneralCategory settings={settings} update={update} />
              )}
              {active === "behavior" && (
                <BehaviorCategory settings={settings} update={update} />
              )}
              {active === "display" && (
                <DisplayCategory settings={settings} update={update} />
              )}
              {active === "themes" && <ThemesCategory />}
              {active === "backgrounds" && <BackgroundImagesCategory />}
              {active === "audio" && (
                <AudioCategory settings={settings} update={update} />
              )}
              {active === "accessibility" && (
                <AccessibilityCategory settings={settings} update={update} />
              )}
              {active === "history" && <HistoryCategory />}
              {active === "recovery" && <DataRecoveryCategory />}
              {active === "shortcuts" && <KeyboardShortcutsCategory />}
              {active === "privacy" && (
                <PrivacyCategory settings={settings} update={update} />
              )}
              {active === "importexport" && <ImportExportCategory />}
              {active === "about" && <AboutCategory />}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="border-t px-5 py-3.5 flex-row flex-wrap justify-between gap-2">
          <Button variant="ghost" onClick={onResetAll} size="sm">
            Reset all to defaults
          </Button>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)} size="sm">
              Cancel
            </Button>
            <Button onClick={onSave} size="sm">
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
