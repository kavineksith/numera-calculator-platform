// src/components/settings/categories/HistoryCategory.tsx
// API-07 fix: "Clear all history" now sends the REQUIRED { confirm: true }
// body (the old no-body request always got a 400 while the UI showed a
// success toast) and toasts based on the actual response status.

"use client";

import { Button } from "@/components/ui/button";
import { SectionTitle } from "./shared";
import { toast } from "sonner";

export function HistoryCategory() {
  const clearAll = async () => {
    if (!window.confirm("Delete ALL history entries? This cannot be undone.")) return;
    try {
      const res = await fetch("/api/history/all", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: true }), // API-07: required confirmation body
      });
      if (!res.ok) throw new Error(String(res.status));
      toast.success("History cleared");
    } catch {
      toast.error("Failed to clear history");
    }
  };
  return (
    <div className="space-y-4">
      <SectionTitle title="History" description="Manage stored calculation history." />
      <Button variant="destructive" onClick={() => void clearAll()}>Clear all history</Button>
      <p className="text-xs opacity-70">
        History is stored in SQLite via the <code>/api/history</code> endpoint.
        Use the side panel to search, filter, sort, star, and reuse entries.
      </p>
    </div>
  );
}
