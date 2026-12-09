// src/hooks/useRecovery.ts
// On mount, attempts to restore the most recent calculator state. Prefers a
// localStorage snapshot if it is newer than the server snapshot.
//
// INT-01 fix (Break 2): the reconciliation used to compare the client's
// epoch-ms `ts` against `server?.ts ?? 0` — a field the server snapshot never
// had (it carries an ISO `updatedAt`), so the server side was ALWAYS 0 and
// local always won. Both sides now compare the shared `updatedAt` ISO string.

"use client";

import { useEffect, useRef } from "react";

export interface RecoveryPayload {
  expression: string;
  result: string;
  mode: string;
  angleUnit: string;
  memory: Record<string, string>;
  version: number;
  updatedAt: string;
}

function timestampOf(payload: RecoveryPayload | null | undefined): number {
  if (!payload?.updatedAt) return 0;
  const t = Date.parse(payload.updatedAt);
  return Number.isNaN(t) ? 0 : t;
}

export function useRecovery(onRestore: (payload: RecoveryPayload) => void) {
  const restored = useRef(false);
  const onRestoreRef = useRef(onRestore);

  // keep the callback fresh without re-running the one-shot restore
  useEffect(() => {
    onRestoreRef.current = onRestore;
  }, [onRestore]);

  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    let localPayload: RecoveryPayload | null = null;
    try {
      const raw = localStorage.getItem("calc.recovery");
      if (raw) localPayload = JSON.parse(raw) as RecoveryPayload;
    } catch {
      /* ignore */
    }
    fetch("/api/recovery")
      .then((r) => r.json())
      .then((data) => {
        const server = (data.snapshot ?? null) as RecoveryPayload | null;
        // INT-01: newest snapshot wins — comparing real timestamps now.
        const localTs = timestampOf(localPayload);
        const serverTs = timestampOf(server);
        if (localPayload && localTs >= serverTs) {
          onRestoreRef.current(localPayload);
          return;
        }
        if (server) onRestoreRef.current(server);
      })
      .catch(() => {
        if (localPayload) onRestoreRef.current(localPayload);
      });
  }, []);
}
