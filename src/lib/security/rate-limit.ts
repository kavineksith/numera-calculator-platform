// src/lib/security/rate-limit.ts
// In-memory token-bucket rate limiter for a single-instance deployment.
//
// API-10 fix: this module is now the SINGLE rate-limit implementation. It is
// used by src/proxy.ts (which covers every /api/* route, including images);
// individual route handlers no longer run a second, redundant limiter.
//
// SEC-01 fix: the client key no longer trusts spoofable headers by default.
//   - TRUSTED_PROXY=true  -> the deployment sits behind a reverse proxy that
//     sets X-Forwarded-For; the LAST XFF entry (the hop our proxy added) is
//     used as the client key.
//   - otherwise          -> X-Forwarded-For / X-Real-IP are IGNORED and all
//     direct connections share one bucket ("direct"). A client cannot pick
//     its own bucket by sending a random XFF header any more.
//
// NOTE: For a distributed / multi-instance deployment this would NOT be
// sufficient — a shared store (Redis, etc.) would be required. The deployment
// target is single-instance self-hosted (documented limitation).

import type { NextRequest } from "next/server";

interface Bucket {
  tokens: number;
  lastRefill: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitOptions {
  key: string;
  maxPerMinute: number;
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetInMs: number;
  limit: number;
}

const WINDOW_MS = 60_000;

/** Determine the rate-limit client key for a request (SEC-01 policy). */
export function clientKeyFromRequest(req: NextRequest): string {
  if (process.env.TRUSTED_PROXY === "true") {
    // Behind a trusted reverse proxy: the last XFF entry is the address our
    // proxy observed (client-supplied entries come first and cannot be
    // trusted to identify the client).
    const xff = req.headers.get("x-forwarded-for");
    if (xff) {
      const hops = xff.split(",").map((s) => s.trim()).filter(Boolean);
      if (hops.length > 0) return hops[hops.length - 1];
    }
    const real = req.headers.get("x-real-ip");
    if (real) return real.trim();
  }
  // Direct deployment: ignore client-supplied IP headers entirely.
  return "direct";
}

/** Consume 1 token. Returns ok:false if limit exceeded. */
export function rateLimit(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  maybeCleanup(now);
  const bucket = buckets.get(opts.key);

  if (!bucket) {
    buckets.set(opts.key, { tokens: opts.maxPerMinute - 1, lastRefill: now });
    return {
      ok: true,
      remaining: opts.maxPerMinute - 1,
      resetInMs: WINDOW_MS,
      limit: opts.maxPerMinute,
    };
  }

  // Refill proportionally based on elapsed time
  const elapsed = now - bucket.lastRefill;
  const refill = Math.min(opts.maxPerMinute, (elapsed / WINDOW_MS) * opts.maxPerMinute);
  bucket.tokens = Math.min(opts.maxPerMinute, bucket.tokens + refill);
  bucket.lastRefill = now;

  if (bucket.tokens < 1) {
    return {
      ok: false,
      remaining: 0,
      resetInMs: Math.max(1000, Math.ceil(WINDOW_MS - elapsed)),
      limit: opts.maxPerMinute,
    };
  }

  bucket.tokens -= 1;
  return {
    ok: true,
    remaining: Math.floor(bucket.tokens),
    resetInMs: WINDOW_MS,
    limit: opts.maxPerMinute,
  };
}

// SEC-01 fix: opportunistic cleanup so the bucket map cannot grow unboundedly
// (the old proxy-side map never removed entries — a memory-exhaustion vector).
let lastCleanup = 0;
function maybeCleanup(now: number): void {
  if (now - lastCleanup < 60_000 && buckets.size < 10_000) return;
  lastCleanup = now;
  const maxAge = 5 * 60_000;
  for (const [key, b] of buckets) {
    if (now - b.lastRefill > maxAge) buckets.delete(key);
  }
}

/** Test hook: reset all buckets. */
export function resetRateLimitsForTests(): void {
  buckets.clear();
}
