# Changelog

All notable changes to the Calculator Platform are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] — 2026-12-09

Responsive layout & real-calculator display release.

### Fixed — Settings dialog

- **Single close button**: the dialog previously rendered TWO close affordances
  (the header X plus the built-in Radix one layered on top-right). The built-in
  one is now disabled (`showCloseButton={false}`) — the header X is the single,
  properly placed close control.
- **Responsive width**: the dialog was effectively stuck at `max-w-lg` on every
  screen ≥640px (the base `DialogContent` keeps its own `sm:max-w-lg`, which
  silently outranked the `max-w-3xl` override). It now widens progressively —
  3xl at sm, 4xl at md, 5xl at lg, 6xl at xl — and stays compact on phones.
- **Responsive sidebar**: on phones the 13-item vertical sidebar (a fixed 12rem
  column) starved the content pane; it is now a horizontally scrollable chip
  bar, returning to a vertical sidebar from md up. The footer wraps cleanly on
  narrow screens.

### Changed — real calculator display behavior (all three modes)

The display previously showed the STALE previous result on the main line while
typing and a permanent "= preview" on the small line — the entry itself was
never visible. The display now follows physical-calculator semantics:

- **While typing**: the main (large) line shows the expression as you enter it
  (operators prettified: `*` → `×`, `/` → `÷`); the top (small) line shows the
  dim **live preview** of the running result (no "=" clutter, suppressed for
  plain numbers).
- **After `=`**: the top line shows the finished calculation `expression =`,
  the main line shows the result.
- **Errors**: message on the top line, `Error` on the main line.
- Long entries auto-shrink the main-line font (4 tiers), then scroll
  horizontally with the **tail kept visible** (hidden scrollbar) instead of
  wrapping mid-number.

### Changed — responsive calculator structure (screen width + device type)

- **Mode-aware card width**: Standard stays phone-like (max-w-md, slightly
  wider at lg); Scientific widens from sm up so its panels can sit side by
  side; Advanced widens at lg for two-column sections.
- **Scientific**: on portrait phones the function grid still stacks above the
  digit grid; from 640px up (every landscape phone, tablet, desktop) the two
  panels sit **side by side** (5fr functions | 4fr digits), roughly halving
  the keypad height.
- **Advanced**: the eight accordion sections flow in **two columns** from lg
  up instead of one very long scroll.
- **Landscape phones / short viewports** (`orientation: landscape` and height
  ≤620px): compact keypad — tighter card padding, smaller display type, 40px
  keys, tighter grid gaps — so the whole calculator fits without scrolling.
  Portrait and desktop keep the roomy 44px (WCAG 2.5.5) layout.
- **Advanced**: in the two-column layout the n/k permutation row's two
  buttons shared one grid cell and "C(n,k)" clipped to "C(" — the buttons
  now get an auto-sized cell (wrapping below the inputs on phones).
- **Touch**: `touch-action: manipulation` on calculator keys removes the
  legacy double-tap-zoom delay — noticeably snappier taps on touch devices
  (min-height moved from an inline style to a class so the landscape rules
  can override it).

## [1.1.1] — 2026-12-09

Legal, third-party transparency and accessibility completeness release.

### Added — third-party software disclosure (the honest inventory)

- **`THIRD_PARTY_NOTICES.md`**: the complete inventory of every third-party
  component — application libraries bundled into the app (React, Next.js,
  Radix UI, Prisma, sharp, decimal.js, zod, …), native components shipped in
  the AppImage (Node.js 22.20.0 with its bundled V8/OpenSSL/libuv/… license
  list, the Prisma Rust query engine, public-domain SQLite, the LGPL-3.0
  libvips stack with its source-availability statement, the MIT AppImage
  runtime), build/test tools that do NOT ship (TypeScript, Tailwind, ESLint,
  Vitest, Bun, appimagetool, the headless-Chromium QA driver), an explicit
  "NOT used" section (Electron, jQuery, Bootstrap, Vite, Sass, anime.js,
  Animate.css, Google Fonts — each with what Numera uses instead), runtime
  system-component dependencies, trademark attribution, and verification
  instructions. Every row carries the exact pinned version, license and the
  upstream **contact link**, plus the standing notice that Numera does not
  own, endorse, guarantee or warrant third-party components.
- **`TERMS.md`**: terms of use & warranty disclaimer — "as is" distribution,
  verification responsibility for calculation results (not for
  safety-critical use), the third-party no-endorsement/no-warranty clause,
  data ownership, acceptable use (notices must travel with redistribution),
  liability limits, export-control statement, severability.
- **`ACCESSIBILITY.md`**: WCAG 2.2 AA conformance statement — implemented
  features (keyboard operability, aria labels, single polite live region,
  TTS, high-contrast/large-text modes, reduced motion), known limitations,
  and the standards mapping (EAA/EN 301 549, ADA, Section 508, ACA, Equality
  Act, DDA).
- **`src/lib/notices.ts`**: the inventory as a typed data module — the
  single source rendered in-app and mirrored in the document above.

### Added — in-app legal surfaces (Settings → About)

- **License**: MIT summary + copyright + the full license text in an
  expandable panel.
- **Third-Party Software**: the disclaimer plus three expandable groups
  (bundled libraries / native AppImage components / build tools that don't
  ship), every entry showing version, license badge and its upstream
  website link; a "your system components" list; and a
  "frequently asked about — NOT used" panel.
- **Legal & Compliance Documents**: PRIVACY, COMPLIANCE,
  THIRD_PARTY_NOTICES, TERMS, ACCESSIBILITY, SECURITY, LICENSE and
  CHANGELOG, served offline from `/legal/…` (synced at build time by the
  new `scripts/sync-legal.mjs`, which runs as the first build step — the
  copies can never drift from the canonical root documents).

### Added — guardrails

- `src/lib/__tests__/notices.test.ts` (7 tests): every dependency declared
  in package.json must be disclosed in the inventory; every entry needs a
  name, version, license and https upstream URL; the asked-about "not
  used" list is pinned; the MIT text ships intact; and `APP_VERSION`
  (new `src/lib/version.ts`) cannot drift from package.json.

### Changed — accessibility

- The OS-level `prefers-reduced-motion` preference is now honored globally
  in CSS (all non-essential animations/transitions collapse), strengthening
  the per-button `motion-reduce` handling from 1.1.0 (WCAG 2.3.3 /
  EN 301 549).

### Changed — packaging

- Stage 01 additionally installs THIRD_PARTY_NOTICES.md, PRIVACY.md,
  COMPLIANCE.md, TERMS.md and ACCESSIBILITY.md into the AppImage's
  documentation directory (`/usr/share/doc/numera/`) beside LICENSE and
  NODE_JS_LICENSE, so the notices travel with the binary itself.
- COMPLIANCE.md gains a full compliance-coverage map (area → in-app surface
  → document); PRIVACY.md's summary now states precisely that third-party
  *services/requests* are absent while the bundled open-source *libraries*
  are disclosed in THIRD_PARTY_NOTICES.md; README indexes the full document
  set.

## [1.1.0] — 2026-12-09

Privacy, compliance, settings-UX and interaction-latency release.

### Added — privacy & compliance framework

- **Region-aware storage-consent banner** (`src/components/consent/`, engine in
  `src/lib/consent.ts`). Regime detected offline from timezone + language:
  GDPR/EU, UK GDPR, CCPA/CPRA (US-Pacific), LGPD/BR, PIPEDA/CA, APPI/JP,
  PIPL/CN, Australian Privacy Act, Swiss nLPD; unknown regions get the
  strictest (opt-in) rule. "Reject all" is as prominent as "Accept all";
  Customize exposes per-category switches; Essential is shown, never
  switchable.
- **Consent is enforced at every write site**, not just in the UI:
  settings persistence, theme persistence + custom-theme create/import,
  history saving, recovery snapshots, offline queue, and background-image
  uploads are each gated by their category. Deletion endpoints are never
  gated (the erasure right must always work). Undecided + opt-in regime =
  nothing optional is written anywhere.
- **New privacy hub** in Settings → Privacy & Security: consent status with
  per-category switches, honest data inventory, your rights under the
  currently detected regime (dynamic), Export all data (JSON) and one-click
  **Delete all my data** (new `POST /api/privacy/purge`, requires
  `{"confirm":true}`; wipes history, snapshots, uploaded images incl. files,
  custom themes, settings; reloads).
- **Full documentation**: `PRIVACY.md` (data inventory, purposes, retention,
  rights, security) and `COMPLIANCE.md` (cookie/storage policy, regime
  matrix, banner rules, enforcement map). README and About tab updated.
- 19 unit tests for the consent engine (regime detection priority, opt-in vs
  opt-out defaults, storage round-trip, corrupt/private-mode handling).
  Suite total: 195.

### Fixed — interaction latency (reported on Linux Mint XFCE)

Measured on a production standalone build with a real headless Chromium:
baseline p95 press-to-paint was 17.3 ms with 1.5 s hitches — the "mushy,
delayed" feel. Causes were paint-expensive effects on software-rendered
desktops, all removed:

- `CalculatorButton`: `transition-all duration-100` + `active:scale-95` +
  `hover:-translate-y-0.5` + `hover:brightness-*` filters → cheap property
  list (`transition-[background-color,border-color,color,opacity,box-shadow]
  duration-75`), press feedback via `active:opacity-90`.
- Calculator card `backdrop-blur-sm` removed (no visual change over a solid
  background; pure cost).
- Sticky header `backdrop-blur` → solid `bg-background/95`.
- Background-image feature: `background-attachment: fixed` dropped
  (re-rasters the viewport on every scroll frame).
- Mode tabs: `transition-all` → `transition-colors`.

### Changed — settings dialog spacing & alignment overhaul

- Every switch row now uses a shared `SettingRow` primitive: label + hint on
  the left, capsule switch right-aligned on the same line, 16px gutter,
  centred across all categories (previously switches rendered BELOW the
  hint, left-aligned, with no consistent gap).
- Content area padding `p-4 → p-5 sm:p-6`, section rhythm `space-y-4 →
  space-y-6`; sidebar items `py-2 → py-2.5` with inset rounded pills; header
  `px-4 py-3 → px-5 py-4`; footer gap widened. New `InfoList` / `Separator`
  primitives.
- SettingsDialog accepts `initialTab` (deep link); the banner's "Learn more"
  opens Settings on the Privacy tab via a `numera:open-settings` event.

### Changed — packaging robustness

- Stages 03/04 read the version from `package.json` (single source of truth)
  so a version bump can never desync from the packaging scripts.
- `vitest.config.ts` collects `src/lib/__tests__` alongside the engine tests.

## [1.0.1] — 2026-12-09

Hotfix release for three console/runtime defects reported against the v1.0.0
AppImage, plus hardening of the theme pipeline against malformed data.

### Fixed — v1.0.0 runtime defects

- **Theme application crashed the UI on every startup** with
  `TypeError: Cannot read properties of undefined (reading 'background')`,
  leaving a broken page and a Next.js error overlay (which in turn triggered
  the `file:///` "Security Error" seen in the browser console). Root cause:
  every theme write path (`seedBuiltIns`, `create`, `update`, `importTheme`)
  persisted `JSON.stringify(<whole theme object>)` into the
  `Theme.configuration` column, while readers (`toThemeDto`, the client's
  `themeConfigToCssVars`) expect the `{colors, sizing, fonts}` subtree — so
  the served `configuration` never had a `colors` key. All write paths now
  persist the subtree.
- **`Content-Security-Policy: … blocked a JavaScript eval (script-src)`**
  console error on page load: the client settings hook value-imported
  `DEFAULT_SETTINGS` from the zod schema module, dragging the zod runtime
  into the browser bundle; zod 4's startup JIT probe calls `new Function("")`,
  which our CSP (no `'unsafe-eval'`) blocks. `DEFAULT_SETTINGS` now lives in
  a zod-free module (`src/lib/settings-defaults.ts`), removing zod from the
  client bundle entirely — the CSP stays strict.
- **The `file:///` security error** was produced by the Next.js error overlay
  rendering a `file://` source link for the uncaught theme `TypeError`; it
  disappears with the crash fixed above.

### Fixed — hardening

- `toThemeDto` (now a pure, unit-tested `src/lib/theme-dto.ts`): rows written
  by v1.0.0 (whole-object shape) are transparently unwrapped, and anything
  that does not validate against `themeConfigurationSchema` is served as
  `configuration: null` — a malformed row can no longer break theme listing
  or rendering. Existing user databases upgrade without data migration.
- `themeConfigToCssVars` is crash-proof: every color/size/font field falls
  back to the schema default instead of throwing, so partial or legacy
  configurations degrade gracefully.
- `sw.js` cache name bumped (`APP_VERSION = "1.0.1"`) so returning offline
  clients drop v1.0.0 caches.
- Regression tests added (`src/engine/__tests__/theme-shape.test.ts`): stored
  shape, legacy unwrap, malformed-row tolerance, crash-proof mapping, and a
  pin that `DEFAULT_SETTINGS` stays deep-equal to `settingsSchema.parse({})`.

## [1.0.0] — 2026-12-08

Stable release. This version is the result of a full-spectrum pre-release audit
(76 documented defects across build, engine, API, security, UI, integration,
database, config and testing) followed by a complete remediation pass.
Every fix below is verified by the expanded test suite (166 vitest tests),
a 49-check live security suite, 41 live production smoke probes, and a
successful production build.

### Fixed — Build & Release (was: no production artifact could be produced)

- **Production build now succeeds.** `export-service` imported non-existent
  functions (`exportHistory`, `exportAllThemes`); both are implemented and
  `GET /api/export` works.
- Removed `typescript.ignoreBuildErrors: true` and `reactStrictMode: false`;
  the build now fails on type errors (0 across the whole codebase).
- Removed the build-time Google Fonts fetch — builds work offline/air-gapped
  (self-contained system font stack).
- `.env.example` and `.gitignore` now ship with the project (setup docs match
  reality).
- Removed the 158-file byte-identical duplicate of `src/` under `tests/`.
- `tsconfig` target raised to ES2020 (BigInt), `noImplicitAny` enabled.
- ESLint safety net restored (0 errors / 0 warnings under default rule sets
  including `react-hooks/exhaustive-deps`).
- Pruned 43 unused dependencies and 32 dead UI components; storage paths are
  anchored to the project root so uploads survive redeploys.

### Fixed — Math Engine (wrong answers are unacceptable in a calculator)

- **Fractions**: crashed with `TypeError: Cannot mix BigInt and other types`
  on 100% of inputs — fixed (including a hidden reciprocal bug in the
  continued-fraction seeds).
- **Large integers**: `isprime`, `pfact`, `gcd`, `lcm`, `p`, `c`, `fact` now
  compute on BigInt end-to-end — exact for arbitrarily large integers
  (previously `isprime(1000000000000000003)` returned "composite" due to
  float64 rounding).
- `root(-8,3)` = **−2** and `nthroot(-27,3)` = **−3** (previously "OVERFLOW").
- `tan(90°)`/`tan(270°)` are undefined (previously 1.6e16); `sin(180°)` = 0,
  `cos(90°)` = 0 exactly in DEG mode; RAD-mode poles detected.
- `gamma(-1)`/`gamma(-2)` are undefined poles (previously −2.56e16 garbage).
- `1.2.3` and `2e` are now tokenizer errors (previously silently evaluated to
  0.36 and 2×e).
- Constants (π, e, φ, τ, γ) carry 50 significant digits (previously ~16).
- Scientific-notation display strips mantissa zeros (`10^15` → `1e+15`,
  previously `1.00000000000e+15`).
- Implicit multiplication now binds at `*`/`/` precedence (`1/2 3` = **1.5**,
  previously 0.1667); can be disabled in Settings.
- Single-value statistics show `—` for sample variance (previously `NaN`).
- 5000-deep nested parens produce a friendly "nested too deeply" error
  (previously a raw stack-overflow message).
- Display formatting honors settings: precision 1–20, sci-notation
  auto/always/never, thousands separators.

### Fixed — API & Backend

- Response sanitizer no longer destroys `Date` objects (every history row
  showed "Invalid Date") or HTML-escapes strings (`R&D` → `R&amp;D`).
- `mode` is validated (arbitrary strings could be persisted).
- `/api/evaluate` errors include the human-readable message.
- `DELETE /api/history/{missing}` returns 404 (previously an unhandled 500).
- Engine-valid `<<`/`>>` expressions can be saved to history.
- Bulk import trusts the caller's results and timestamps (contract fixed).
- `PATCH` star honors the requested value (previously toggled blindly).
- Single rate limiter with class budgets (300 reads/min, 120 writes/min,
  health exempt) — normal usage no longer self-throttles.
- Themes API returns `configuration` as a parsed object.
- `/api/health` reports the real package version.
- Image uploads are quota-capped (200 images / 50 MB default); deletions
  unlink files before DB rows (no orphans).
- Settings survive partial corruption (section-by-section merge + warning
  log instead of silent full reset).

### Fixed — Security

- Rate limiter no longer trusts spoofable `X-Forwarded-For` (per-instance
  bucket by default; `TRUSTED_PROXY` opt-in) and cleans up stale buckets.
- Dead CSRF token module removed; the active Origin-based rejection is now
  the documented control (docs match reality).
- The dangerous query-parameter reverse proxy (`?XTransformPort=…`) is gone
  from the Caddyfile.
- Built-in themes cannot be edited, renamed, deleted, or hijacked via
  `overwrite:true` imports; seeding is idempotent and non-destructive.

### Fixed — Frontend & Integration (four severed feature chains reconnected)

- **Recovery**: client and server now speak the same payload contract;
  newest-wins reconciliation compares real timestamps; the memory register is
  restored across reloads.
- **Settings**: every control binds a real schema field, and the settings are
  actually consumed (angle unit, default mode, precision, rounding, thousands
  separators, repeat-equals, implicit multiplication, display options, audio,
  accessibility, privacy). One shared settings context (previously 3–4
  competing fetches).
- **Themes**: the editor saves through the real schema (previously every save
  returned 400), exports round-trip through the importer, and **custom themes
  render** — every theme is applied as CSS variables from its stored
  configuration, with the built-in definitions living in exactly one place.
- **Import/Export**: export downloads a complete JSON; import bulk-inserts
  via `PUT /api/history` (previously POSTed to a GET-only route — never
  worked).
- **Offline queue**: replays with status checks — failed entries are retried,
  permanently-rejected entries are dropped, nothing is silently lost; drains
  on page load, not just the `online` event.
- Standard-mode `%` applies percentage semantics (`200+10%` = 222).
- Repeat-equals no longer mis-parses `1e-5` exponents (tokenizer-based).
- ± toggle no longer corrupts `-(5)*(3)`.
- Memory register keeps full precision (Decimal strings, not float64).
- TTS speaks the result of the evaluation that just completed (previously the
  previous result) and no longer crashes — the audio settings shape matches
  the schema.
- History search is debounced with stale-response protection.
- Screen-reader announcements: exactly one polite region, results/errors only.
- Scientific buttons carry aria-labels; `logₙ` inserts `logb` (was `log`
  base-10); `mod` inserts `mod` (was `%`).
- Duplicate settings tabs removed; dead Radix toast stack removed;
  background images actually display when set.

### Changed

- Database schema: 5 models (`MemoryRegister` and `ApplicationSetting` were
  dead code and have been removed, along with the unused `transforms` column).
- Built-in themes seed automatically at server start (idempotent); the
  drifted `prisma/seed.js` fourth copy is gone.
- Version bumped to 1.0.0 everywhere (single source: `package.json`).

### Added — Tests

- 57 new tests: a v1.0 regression suite covering every engine defect above,
  and **API contract tests** pinning the exact client payload ↔ server schema
  shapes at every integration seam (the class of bug that caused the four
  severed chains).
- Live security suite updated for the new rate-limit policy and extended with
  raw-HTTP verb-tampering checks.

### Added — Branding & Desktop Packaging (1.0.0 final)

- **Numera brand kit integrated**: app icons (16–1024 px) and horizontal
  logos (light/dark variants) ship in `public/`; browser favicons and the
  apple-touch icon use the new icon set; the header and About panel carry
  the Numera identity. Legacy `public/logo.svg` removed.
- **AppImage distribution** for x86_64 Linux (verified against Linux Mint
  22.3, glibc 2.39): self-contained bundle with Node.js 22 LTS, SQLite
  engine and image libraries; per-user data under `~/.local/share/numera`;
  single-instance launcher with start/stop/status commands. Packaging sets
  `experimental.isrFlushToDisk: false` so the server never writes inside the
  read-only AppImage mount (no behaviour change; the route cache stays in
  memory).
- Development, audit and QA working documents (INSTALLATION, ARCHITECTURE,
  API_DOCUMENTATION, DATABASE_SCHEMA, SECURITY, TESTING, CONTRIBUTING,
  START_HERE, V1.0_VERIFICATION_REPORT) were removed from the shipped
  source tree; README, USER_GUIDE and CHANGELOG remain.
- **Lint toolchain drift fixed**: reinstalling dependencies after the v1.0
  dependency prune resolved `eslint-config-next` 16.5 with
  `eslint-plugin-react-hooks` 7.1, whose recommended preset enables new
  compiler-powered rules. The calculator context was refactored so the
  reducer is fully pure — engine options now live in the reducer state
  (`SET_ANGLE` keeps `angleUnit` in sync; a new `SYNC_ENGINE_OPTS` action
  feeds the persisted settings) instead of being mirrored into a ref during
  render; `useIsMobile` now uses `useSyncExternalStore`. The remaining
  mount-time fetch/hydration effects are intentional (documented in
  `eslint.config.mjs`); `lint --max-warnings 0` passes again from a clean
  install.

## [0.1.0] — 2026-11-10

Initial release.
