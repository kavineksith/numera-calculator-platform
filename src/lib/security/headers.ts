// src/lib/security/headers.ts
// Security headers + helper to build a JSON response with security headers
// applied uniformly across all API routes.

import { NextResponse } from "next/server";

export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  "X-DNS-Prefetch-Control": "off",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

// Content Security Policy.
// NOTE (SEC-03 / CFG-04 fix): Next.js requires 'unsafe-inline' in script-src
// and style-src for its hydration bootstrap and Tailwind styles, so this is
// NOT a nonce-based "strict" CSP. The docs describe it accurately now. For a
// nonce-based CSP, middleware would need to generate per-request nonces.
export const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/**
 * Recursively walk a value and drop prototype-pollution keys
 * (`__proto__`, `constructor`, `prototype`).
 *
 * API-03/API-04 fix (SEC-04): the previous version of this walker also
 * HTML-escaped every string and destroyed `Date` objects (they have no
 * enumerable own properties, so Object.entries() turned them into `{}`).
 * That corrupted every API response: `createdAt` came back as `{}` (the UI
 * showed "Invalid Date" on every history row) and strings round-tripped
 * mangled (`R&D` -> `R&amp;D`). HTML escaping belongs at the render layer
 * (React already escapes); the JSON transport must carry data verbatim.
 * `Date` objects are now passed through untouched so NextResponse.json
 * ISO-stringifies them normally.
 */
function sanitizeJsonValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value; // verbatim — no escaping at the transport layer
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeJsonValue);
  }
  if (value instanceof Date) {
    return value; // API-03 fix: pass Dates through for JSON serialization
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      // Skip __proto__ / constructor keys to prevent prototype pollution.
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      out[k] = sanitizeJsonValue(v);
    }
    return out;
  }
  return value;
}

/** Apply security headers to a Headers object (used by API routes). */
export function applySecurityHeaders(headers: Headers): void {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  headers.set("Content-Security-Policy", CSP_POLICY);
}

/**
 * Build a JSON NextResponse with security headers attached and
 * prototype-pollution keys stripped from the payload. Use this for every
 * API response so CSP / X-Frame-Options etc. are applied uniformly.
 */
export function jsonBody(
  payload: unknown,
  init?: ResponseInit,
): NextResponse {
  const sanitized = sanitizeJsonValue(payload);
  const res = NextResponse.json(sanitized, init);
  applySecurityHeaders(res.headers);
  return res;
}
