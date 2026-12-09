# Security

This document describes the security controls implemented in the Calculator Platform, following OWASP guidance. It describes the **shipped system as verified** — every claim below is backed by the live security suite (`tests/security/run.js`, 49 checks) or the vitest suite.

## Threat Model

The Calculator Platform is a **single-instance, self-hosted** application. The threat model assumes:
- A single trusted user (or a small set of trusted users on a private network).
- No multi-tenant isolation requirements.
- The deployment environment has filesystem persistence (NOT serverless).
- **No authentication by design**: anyone who can reach the port can read/modify all data (history, themes, settings, uploads). Do not expose the port to untrusted networks; put it behind a reverse proxy with TLS on a private network.

## Controls

### 1. Input Validation (OWASP A03:2021 — Injection)

**Zod schemas** validate every API payload before it reaches the database — including the `mode` and `angleUnit` enum fields:

| Endpoint            | Schema                            | File                          |
| ------------------- | --------------------------------- | ----------------------------- |
| `/api/history` POST/PUT | `evaluateRequestSchema` / bulk import array | `src/lib/validation/expression.ts` |
| `/api/history` GET  | `historyQuerySchema`              | `src/lib/validation/expression.ts` |
| `/api/settings` PUT  | `settingsSchema`                  | `src/lib/validation/settings.ts` |
| `/api/themes` POST/PUT | `themeConfigSchema`            | `src/lib/validation/theme.ts` |
| `/api/themes/import` POST | `themeConfigSchema`           | `src/lib/validation/theme.ts` |
| `/api/images` POST   | magic-byte + size + dimension + quota | `src/lib/validation/image.ts` |
| `/api/recovery` POST | `snapshotPayloadSchema`           | `src/services/recovery-service.ts` |
| `/api/evaluate` POST | `evaluateRequestSchema`           | `src/lib/validation/expression.ts` |

Validation runs on the **server** even when the client also validates — defense in depth.

### 2. SQL Injection

Prisma's parameterized query API is used everywhere. **No raw SQL** is constructed from user input. History search uses Prisma `contains` (parameterized; case-insensitive for ASCII under SQLite).

### 3. XSS (Cross-Site Scripting)

- **Content-Security-Policy** (not nonce-based — see Limitations):
  ```
  default-src 'self';
  script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self' data:;
  connect-src 'self';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  ```
  - No remote scripts (no CDN dependencies for core functionality).
  - `unsafe-inline` for scripts/styles is required by Next.js hydration + Tailwind. This is documented honestly: the CSP is a strong **defense-in-depth layer**, not a strict nonce-based CSP.
  - `frame-ancestors 'none'` prevents clickjacking.
- **No `dangerouslySetInnerHTML`** anywhere in the codebase (the one inline `<script>` in `layout.tsx` is a fixed, audited string that applies cached theme colors — no user input).
- **React escapes** all interpolated values by default; the API transport layer carries data **verbatim** (no server-side HTML escaping — escaping belongs to the render layer).
- Imported themes are JSON-only — **no JS/CSS/HTML is ever executed** from user input.

### 4. CSRF (Cross-Site Request Forgery)

The active CSRF defense is **Origin-based rejection at the proxy** (`src/proxy.ts`): every mutating request (POST/PUT/PATCH/DELETE) must carry an `Origin` or `Referer` matching the server host, or be listed in `ALLOWED_ORIGINS`. Cross-origin mutations are rejected with **403** (verified by the security suite).

- Requests with **no Origin AND no Referer** (curl, native clients) are accepted by design — they cannot be CSRF attacks (a browser-initiated cross-site request always carries one of the headers). This is a deliberate trade-off for scriptability; non-browser clients are part of the trusted threat model.
- Destructive operations carry a **second gate**: `DELETE /api/history/all` additionally requires `{ "confirm": true }` in the body.

(A previous revision shipped an unused double-submit CSRF token module; it was dead code — never issued to clients, never validated — and has been removed so that this document describes reality.)

### 5. Path Traversal

Uploaded files are stored in `storage/uploads/` using **randomized internal filenames** (16-byte hex). The user-supplied filename is sanitized (path components stripped, unsafe characters replaced with `_`) and stored only as metadata. `[id]` route parameters are checked for `..`, `/`, `\` before use.

The `isPathSafe(base, target)` helper in `src/lib/storage/paths.ts` verifies that resolved file paths remain inside the storage directory. Every image-serving endpoint checks this before reading from disk.

### 6. File Upload Security

The `/api/images` POST endpoint enforces:

1. **Storage quota** — max 200 images / 50 MB total per instance (configurable via `MAX_IMAGE_COUNT` / `MAX_TOTAL_STORAGE_MB`).
2. **File size limit** (5 MB default).
3. **Dimension limit** (≤ 4000 × 4000 pixels).
4. **Total pixel count limit** (≤ 16 M pixels).
5. **Magic-byte verification** — the actual file type is detected by inspecting the first few bytes:
   - PNG: `89 50 4E 47`
   - JPEG: `FF D8 FF`
   - WebP: `52 49 46 46` + `57 45 42 50` (at offset 8)
   - GIF: `47 49 46 38`

   The client-provided `Content-Type` header is **never trusted** — only the magic bytes determine the accepted MIME type.
6. **Image decode validation** — `sharp` is called to decode the image; truncated or malformed files fail at this step.
7. **Randomized filename** — the internal storage filename is `crypto.randomBytes(16).toString("hex") + ext`, never the user-supplied name.
8. **Path safety check** — the resolved file path is verified to be inside `storage/uploads/`.
9. **Storage outside `public/`** — uploaded files are NEVER placed in `public/`. They are served via `/api/images/[id]` which sets proper `Content-Type`, `Content-Disposition: inline`, and `Cache-Control: private, max-age=3600` headers.
10. **Deletion order** — the file is unlinked BEFORE the DB row is deleted, so a failed unlink never orphans the file.

### 7. Rate Limiting

A **single token-bucket rate limiter** runs in the proxy (`src/lib/security/rate-limit.ts`) over all `/api/*` routes with **class budgets**:

- Reads (GET/HEAD/OPTIONS): **300 requests/min** per client (configurable via `RATE_LIMIT_PER_MIN`).
- Writes (POST/PUT/PATCH/DELETE): **120 requests/min** per client (configurable via `RATE_LIMIT_WRITE_PER_MIN`).
- `/api/health` is **exempt** (monitoring must never be throttled and must not consume user budget).

- When exceeded, returns `429 Too Many Requests` with a `Retry-After` header; `X-RateLimit-*` headers are set on successful responses.
- **Client identity policy (anti-spoofing):** by default, client-supplied `X-Forwarded-For` / `X-Real-IP` headers are **ignored** (they are trivially spoofable) and all direct clients share one bucket. Set `TRUSTED_PROXY=true` only when running behind a trusted reverse proxy — then the **last** XFF hop (added by your proxy) is used.
- Bucket state is in-memory with periodic cleanup (suitable for single-instance deployment — **not** for distributed deployments, see Limitations below).

### 8. Theme Import Safety

Themes are imported as **JSON only**. The `themeConfigSchema` validates:
- All color values match hex / `rgba()` / `transparent` patterns.
- All sizing values are within bounds (e.g. `cornerRadius: 0–32`).
- No JavaScript, no HTML, no CSS rules — only structured data.
- The configuration is stored in the database as a JSON string and parsed back when loaded. **No theme content is ever executed.**
- **Built-in themes are immutable**: `update`, `delete`, and `import-with-overwrite` all refuse to touch `isBuiltIn` rows (verified by the security suite).

### 9. SSRF (Server-Side Request Forgery)

The application makes **no outbound requests** based on user input (verified by the security suite — no remote-fetch endpoint exists). The shipped `Caddyfile` is a plain reverse proxy (an earlier revision accidentally shipped a query-parameter-controlled proxy — removed).

### 10. Security Headers

Every response includes:
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
X-DNS-Prefetch-Control: off
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Content-Security-Policy: <see above>
```

### 11. Error Handling

- The math engine raises **typed errors** with human-readable messages. No internal stack traces are exposed to the UI — only the error message.
- API routes catch all exceptions and return typed JSON errors (400/404/409/429/500) — e.g. deleting a missing history row returns **404**, not an unhandled Prisma 500.
- All API responses pass through a sanitizer that strips `__proto__`/`constructor`/`prototype` keys (prototype-pollution defense) without altering data.

### 12. HTTP Method Policy

The proxy rejects non-allowed methods with **405**. `TRACE`/`TRACK` are additionally rejected by the runtime itself as WHATWG-forbidden methods (the request never reaches application code). `OPTIONS` and `HEAD` are supported.

## Test Coverage

- **Live security suite** (`tests/security/run.js`, 49 checks): headers, SQLi, XSS-at-validation, path traversal, cross-origin rejection, theme-import attacks (embedded JS, prototype pollution, CSS injection, bulk DoS), image-upload attacks, expression injection, SSRF absence, rate-limit triggering, built-in theme protection. Run with `bun run security` against a live instance.
- **Vitest suite** (166 tests): engine edge cases with security implications (division by zero, √(-1), log(0), overflow, malformed expressions, arity mismatches) plus v1.0 regression tests and **client↔server contract tests** pinning the exact payload shapes at every integration seam.

## Known Limitations

1. **Single-instance rate limiting:** The in-memory token bucket does not protect multi-instance deployments. For distributed deployments, use Redis or similar shared state.
2. **Serverless SQLite:** The deployment target assumes a persistent filesystem. Serverless platforms do NOT preserve SQLite across invocations.
3. **`unsafe-inline` in CSP:** Required for Next.js hydration and Tailwind CSS. A stricter CSP would require per-request nonces (possible future work; not implemented).
4. **No authentication:** The application assumes a trusted user on a private network. Exposing it publicly makes all data (including the one-request full export at `/api/export`) available to anyone who can reach the port.
5. **No HTTPS enforcement:** The application does not redirect HTTP to HTTPS. Use a reverse proxy (Caddy, Nginx) to terminate TLS — see the commented TLS block in the `Caddyfile`.
6. **Recovery snapshot migration:** Version 1 snapshots are accepted as-is. Future schema changes will need explicit migration logic.
7. **`/api/export` exports everything without confirmation** — by design for a personal tool; do not expose the instance publicly.

## Reporting Vulnerabilities

If you discover a security issue, please do not open a public issue. Document the vulnerability and proposed fix, then submit a private security advisory.
