// src/components/settings/categories/DataRecoveryCategory.tsx
// UI-10 fix: renders the ACTUAL snapshot shape returned by /api/recovery
// ({expression, result, mode, angleUnit, memory: Record<string,string>,
// version, updatedAt}) — the old panel expected {memory: number, ts: number}
// and displayed "[object Object]" / "Invalid Date".

"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { SectionTitle } from "./shared";
import { toast } from "sonner";

interface RecoveryPayload {
  expression: string;
  result: string;
  mode: string;
  angleUnit: string;
  memory: Record<string, string>;
  version: number;
  updatedAt: string;
}

export function DataRecoveryCategory() {
  const [latest, setLatest] = useState<RecoveryPayload | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/recovery")
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setLatest(data.snapshot ?? null);
      })
      .catch(() => {
        if (!cancelled) setLatest(null);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const clear = async () => {
    try {
      await fetch("/api/recovery", { method: "DELETE" });
      setLatest(null);
      toast.success("Recovery snapshots cleared");
    } catch {
      toast.error("Failed to clear snapshots");
    }
  };

  const memoryEntries = latest ? Object.entries(latest.memory ?? {}) : [];

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Data Recovery"
        description="Snapshots let you resume after a refresh or crash."
      />
      {latest ? (
        <div className="rounded-md border p-3 text-sm space-y-1">
          <div><span className="opacity-70">Expression:</span> <code>{latest.expression || "—"}</code></div>
          <div><span className="opacity-70">Result:</span> <code>{latest.result || "—"}</code></div>
          <div><span className="opacity-70">Mode:</span> {latest.mode}</div>
          <div><span className="opacity-70">Angle:</span> {latest.angleUnit}</div>
          <div><span className="opacity-70">Memory:</span>{" "}
            {memoryEntries.length === 0
              ? "empty"
              : memoryEntries.map(([k, v]) => `${k}=${v}`).join(", ")}
          </div>
          <div><span className="opacity-70">Saved:</span> {new Date(latest.updatedAt).toLocaleString()}</div>
        </div>
      ) : (
        <p className="text-sm opacity-70">No snapshot stored.</p>
      )}
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setRefreshKey((k) => k + 1)}>Refresh</Button>
        <Button variant="destructive" onClick={() => void clear()}>Clear snapshots</Button>
      </div>
    </div>
  );
}
