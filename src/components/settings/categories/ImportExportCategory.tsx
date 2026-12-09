// src/components/settings/categories/ImportExportCategory.tsx
// INT-04 fix: import used to POST to /api/export (a GET-only route — the
// feature could never work). It now PUTs the entries to /api/history (the
// bulk-import endpoint), trusting the file's own results (API-08).

"use client";

import { Button } from "@/components/ui/button";
import { SectionTitle } from "./shared";
import { toast } from "sonner";
import { useRef } from "react";

interface ExportFileEntry {
  expression: string;
  result: string;
  mode: "standard" | "scientific" | "advanced";
  angleUnit?: "deg" | "rad" | null;
  error?: string | null;
}

export function ImportExportCategory() {
  const fileRef = useRef<HTMLInputElement>(null);

  const onExport = () => {
    window.open("/api/export", "_blank");
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    try {
      const parsed = JSON.parse(text);
      // Accept either a bare array or an export file ({ history: [...] }).
      const entries: ExportFileEntry[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.history)
          ? parsed.history
          : null;
      if (!entries) {
        toast.error("Not a history export file");
        return;
      }
      const payload = entries.slice(0, 100).map((entry) => ({
        expression: entry.expression,
        result: entry.result,
        mode: entry.mode,
        angleUnit: entry.angleUnit ?? null,
        // schema wants string|undefined — export rows carry `error: null`
        error: entry.error ?? undefined,
      }));
      // INT-04: bulk import is PUT /api/history — the old code POSTed to
      // /api/export, a GET-only route, so import never worked.
      const res = await fetch("/api/history", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Imported ${data.imported} history entries`);
      } else {
        toast.error(data.error ?? "Import failed");
      }
    } catch {
      toast.error("Invalid JSON file");
    } finally {
      // allow re-selecting the same file
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <SectionTitle title="Import & Export" description="Backup or restore calculation history." />
      <Button onClick={onExport}>Export history (JSON)</Button>
      <div>
        <Button variant="outline" onClick={() => fileRef.current?.click()}>
          Import history (JSON)
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={onImport}
          className="hidden"
        />
      </div>
      <p className="text-xs opacity-70">
        Imported entries keep their original results and order (up to 100 per
        import). Export includes history and themes.
      </p>
    </div>
  );
}
