# Numera Calculator Platform

A professional, production-grade multi-mode calculator built with **Next.js 16**, **TypeScript**, **Prisma ORM** (SQLite), and a **pure-TypeScript math engine** using **Decimal.js** for arbitrary-precision arithmetic.

![Tech Stack](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Prisma](https://img.shields.io/badge/Prisma-6-blue) ![Vitest](https://img.shields.io/badge/Tests-202%20passing-brightgreen)

## Privacy, Compliance & Legal (v1.1.1)

Numera is **local-first**: the server binds to `127.0.0.1`, makes no
third-party requests, and sets no cookies. All optional storage is gated by a
region-aware consent banner (GDPR/UK GDPR, CCPA/CPRA, LGPD, PIPEDA, APPI,
PIPL, Australian Privacy Act, Swiss nLPD) whose choices are enforced at every
write site — not just in the UI.

- In-app: consent banner + **Settings → Privacy & Security** (data inventory,
  per-regime rights, JSON export, one-click delete-all)
- In-app: **Settings → About** — MIT license text, the complete third-party
  software inventory (licenses + upstream links), the no-warranty disclaimer,
  and every legal document served offline from `/legal/…`
- Docs: [PRIVACY.md](./PRIVACY.md) · [COMPLIANCE.md](./COMPLIANCE.md) ·
  [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) · [TERMS.md](./TERMS.md) ·
  [ACCESSIBILITY.md](./ACCESSIBILITY.md)

**Third-party software, honestly stated:** Numera bundles open-source
components (Next.js, React, Radix UI, Prisma, sharp/libvips, Node.js and
more — full inventory in THIRD_PARTY_NOTICES.md). They belong to their own
projects under their own licenses; Numera does not guarantee or warrant any
of them — contact the upstream projects via the links in the inventory. It is
*not* built with Electron, jQuery, Bootstrap, Vite, Sass, anime.js or
Animate.css (THIRD_PARTY_NOTICES.md §4 states what is used instead).

## Features

### Three Calculator Modes

| Mode         | Capabilities                                                                                |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Standard** | +, -, *, /, % (percentage), +/-, x², √, 1/x, full memory (MC/MR/M+/M-/MS), CE, AC, Backspace, repeat =  |
| **Scientific** | Powers, roots (incl. n-th root), factorial, abs, trig (sin/cos/tan + inverses + hyperbolic), logarithms (log₁₀, ln, logₙ via `logb`), exp, constants (π, e, φ, τ, γ), DEG/RAD toggle, nested parentheses, scientific notation |
| **Advanced** | Number theory (GCD, LCM, isPrime, prime factorization, P(n,k), C(n,k) — exact for arbitrarily large integers) · Statistics (mean, median, mode, variance, stddev, sum, min, max) · Fractions (decimal → fraction, mixed numbers) · Programmer mode (BIN/OCT/DEC/HEX, bitwise AND/OR/XOR/NOT/`<<`/`>>`) · Unit conversion · Date diff · Random |

### Mathematical Engine

- **Independent of React, Next.js, Prisma, and the browser** — pure TypeScript modules under `src/engine/`.
- **Tokenizer → Parser → AST → Evaluator** pipeline (no `eval()` or `new Function()`).
- Recursive-descent parser with **precedence climbing**, right-associative `^`, implicit multiplication (`2π`, `2(3+1)` — binds at `*`/`/` precedence, and can be disabled in Settings).
- **Decimal.js** for arbitrary-precision arithmetic (50 internal significant digits, display precision configurable 1–20 in Settings). Integer-domain functions (factorial, gcd, lcm, isprime, factorization, P, C) compute on **BigInt end-to-end** — exact for arbitrarily large integers.
- Constants (π, e, φ, τ, γ) carry 50 significant digits.
- Transcendental functions use native floating-point with documented tolerances (~15–16 significant digits).
- Strict handling of edge cases: division by zero, √(-1), log(0), log(-1), (-1)!, Γ at poles, tan at 90°/270°, overflow, malformed expressions (`1.2.3`, `2e` are parse errors, not silent wrong answers), expression nesting depth cap.
- **202 tests passing** across 13 suites (arithmetic, precedence, scientific, trigonometry, edge-cases, number-theory, statistics, programmer, v1.0 regression, API contracts, theme-shape regression, consent engine, third-party notices).

### Backend & Database

- **Next.js App Router** with Route Handlers under `/api/*`.
- **Prisma ORM** + **SQLite** for persistent storage.
- 5 database models: `CalculationHistory`, `UserPreference`, `Theme`, `UploadedImage`, `RecoverySnapshot`.
- Services encapsulate all business logic; the image, recovery, and theme domains expose repository modules that their services compose. Prisma Client is server-only.
- Built-in themes are seeded automatically at server start (idempotent, create-only) — no separate seed step.
- Production build: `npm run build` (fully offline — no Google Fonts fetch), `npm start` runs the standalone server.

### Security

- **Content-Security-Policy** (`default-src 'self'`; `script-src`/`style-src` include `'unsafe-inline'`, which Next.js requires for its hydration bootstrap — not a nonce-based strict CSP).
- Security headers: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP.
- **Rate limiting** — one limiter (proxy-level, class budgets): 300 reads/min + 120 writes/min per client by default; `/api/health` is exempt. Direct deployments ignore spoofable `X-Forwarded-For`; set `TRUSTED_PROXY=true` behind a reverse proxy.
- **Zod** validation on every API payload (expressions, mode, angle unit, themes, settings, image uploads, history queries).
- Image upload validation: magic-byte verification (NEVER trusts client MIME), file-size + dimension caps, **storage quota** (200 images / 50 MB default), randomized internal filenames, storage outside `public/`.
- Theme imports are **JSON-validated** — never executed (no JS/CSS/HTML from user input). Built-in themes cannot be edited, renamed, deleted, or hijacked via import.
- Path-traversal protection on file access; prototype-pollution key filtering on all responses.

### Settings (all persisted, all consumed)

Angle unit, default mode, thousands separators, auto-save history, repeat-equals, implicit multiplication, rounding mode, display precision, appearance, expression line, history timestamps, scientific-notation policy, audio (incl. per-stream toggles, TTS voice/rate/volume/language), accessibility (reduced motion, high contrast, large text, screen-reader announcements), privacy (save history). One shared fetch for the whole app.

### Themes & Customization

- 10 built-in themes: Light, Dark, Midnight, OLED Black, Classic Calculator, Modern Glass, Liquid Glass, Transparent, Minimal, High Contrast.
- **Single source of truth**: theme definitions live only in `theme-service.ts`; every theme (built-in or custom) is applied at runtime as CSS custom properties from its stored configuration — custom themes render exactly like built-ins.
- Theme editor with color pickers, sizing sliders, font selectors — saves via the real API schema.
- Import/export themes as JSON (Zod-validated); editor exports round-trip through the importer.
- No theme flash on reload (cached variables are re-applied before hydration).

### History & Recovery

- Calculations save to SQLite (gated by the Save-history settings), with an offline queue that replays reliably on reconnect (only failed/transient entries are retried — no silent data loss).
- History panel with debounced search (case-insensitive), mode filter, sort asc/desc, star, delete one / clear all (confirmation required), pagination (20/page).
- Reuse expression (loads into calculator), copy result to clipboard.
- Export history as JSON, import from JSON (original results and order preserved).
- **Recovery snapshots** saved to SQLite + localStorage with memory register included; newest-wins reconciliation on reload.

### Audio & TTS

- Synthesized click/operator/error/result sounds via the **Web Audio API** (no external audio files) — each stream individually toggleable.
- **Speech synthesis** (TTS) for spoken results — configurable voice, rate, volume, language. Announces the result of the evaluation that just completed.

### Accessibility (WCAG 2.2 AA)

- Semantic HTML (`main`, `header`, `nav`, `section`).
- `aria-label` on every interactive element (scientific grid included).
- Visible focus rings, keyboard navigation, 44px touch targets.
- Reduced-motion, large-text, and high-contrast options (Settings → Accessibility).
- Exactly one polite live region, announcing results and errors only.

### Offline Support

- **Service worker** caches the application shell + static assets (versioned cache name, same-origin only).
- Math engine runs entirely client-side — calculations work without a network.
- History writes are queued in `localStorage` (capped) and flushed on reconnect or next page load.
- Online/offline indicator in the header.

## Quick Start

```bash
# Install dependencies (Node 20+ or Bun 1.3+)
bun install        # or: npm install

# Configure environment
cp .env.example .env

# Initialize the database
bun run db:push    # or: npx prisma db push

# Verify: tests, types, lint
bun run test       # 195 tests
bun run typecheck  # 0 errors
bun run lint       # 0 errors, 0 warnings

# Start the dev server (Next.js will auto-start on port 3000)
bun run dev        # or: npm run dev

# Production
bun run build && bun run start
```

Open the preview panel to view the application.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19
- **Language:** TypeScript 5 (strict, `noImplicitAny`, ES2020)
- **Styling:** Tailwind CSS 4 + shadcn/ui (New York)
- **Database:** Prisma ORM + SQLite
- **Math:** Decimal.js (arbitrary precision) + BigInt (integer-domain functions)
- **Validation:** Zod
- **Tests:** Vitest (202 passing)
- **Icons:** Lucide React (bundled)
- **Image processing:** Sharp

## Documentation

- [USER_GUIDE.md](./USER_GUIDE.md) — How to use every feature
- [PRIVACY.md](./PRIVACY.md) — Privacy policy: what data, where, why, your rights
- [COMPLIANCE.md](./COMPLIANCE.md) — Cookie/storage consent + regional regime matrix + coverage map
- [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) — Every third-party component, license and upstream contact
- [TERMS.md](./TERMS.md) — Terms of use & warranty disclaimer
- [ACCESSIBILITY.md](./ACCESSIBILITY.md) — WCAG 2.2 AA statement & standards mapping
- [SECURITY.md](./SECURITY.md) — Threat model & implemented controls
- [CHANGELOG.md](./CHANGELOG.md) — Release history

## Brand Assets

The `public/` directory ships the Numera brand kit: square app icons
(`numera-icon-16.png` … `numera-icon-1024.png`), and the horizontal logos for
light (`numera-logo.png`) and dark (`numera-logo-dark.png`) backgrounds.
Palette: Midnight `#0F172A`, Emerald `#10B981`, Cyan `#67E8F9`, Amber `#F59E0B`.

## Project Structure

```
src/
  app/
    api/                    # REST API route handlers
      health/ history/ themes/ images/ recovery/ export/ settings/ evaluate/ privacy/
    layout.tsx  page.tsx    # Single-page calculator UI
  components/
    calculator/             # Calculator, StandardCalculator, ScientificCalculator, AdvancedCalculator
    display/                # LcdDisplay, ErrorRibbon
    history/                # HistoryPanel, HistoryItem
    themes/                 # ThemePicker, ThemeEditor, ThemeImporter
    consent/                # ConsentBanner (region-aware storage consent)
    settings/               # SettingsDialog + 13 category components
    notifications/          # ToastHost (sonner — single toast system)
    accessibility/          # LiveRegion
  context/                  # CalculatorContext (reducer-backed state)
  engine/                   # PURE TS math engine (no React/Next/Prisma)
    tokenizer/ parser/ evaluator/ precision/ advanced/
    __tests__/              # vitest suites (engine + regression + API contracts)
  hooks/                    # useKeyboard, useAudio, useThemes, useSettings, useRecovery, useConsent
  lib/
    db.ts                   # Prisma Client singleton (server-only)
    consent.ts              # consent engine: regimes, storage, load/save
    __tests__/              # consent unit tests
    validation/             # Zod schemas (theme, expression, image, settings)
    security/               # rate-limit, headers
    storage/                # paths (outside public/)
    theme-vars.ts           # theme config -> CSS custom properties
  services/                 # history, theme, settings, image, recovery, export
  repositories/             # image-repo, recovery-repo, theme-repo (composed by services)
  instrumentation.ts        # server-boot hooks (built-in theme seeding)
  proxy.ts                  # Next.js 16 proxy (formerly middleware) — CSP, headers, rate limit
  styles/themes.css         # :root defaults + accessibility attribute styles
prisma/
  schema.prisma             # 5 models
storage/                    # uploads/ (NEVER in public/; project-root anchored)
public/
  numera-icon-*.png        # Numera brand icons (16-1024, favicons + UI)
  numera-logo*.png         # Horizontal logos (light/dark variants)
  sw.js                    # Service worker (versioned cache)
tests/
  security/run.js           # 49-check live security suite
vitest.config.ts
```

## License

MIT License — see [`LICENSE`](./LICENSE). Third-party components remain
under their own licenses — see
[`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
