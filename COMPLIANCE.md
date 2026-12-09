# Numera Calculator — Cookie, Storage & Regional Compliance

**Version:** 1.1.1 · **Effective:** 2026-12-09

This document defines how Numera's consent system works, which "cookies"
actually exist (spoiler: none in the classic sense), and how the app maps
every user to a regional regime — then honors it.

---

## 1. Cookies: the honest statement

**Numera sets zero HTTP cookies.** The server never issues a `Set-Cookie`
header. There are no advertising, analytics or cross-site cookies, because
the app contains no advertising, analytics or third-party code of any kind.

What the app *can* use is **local storage on your own machine** (browser
`localStorage` + a local SQLite DB + image files). Regulators in several
regimes treat such local storage like cookies for consent purposes
(e.g. the ePrivacy Directive's "information stored on terminal equipment"),
so Numera applies the **same consent discipline to all of it**:

| Consent category | Contents | Gated writes |
|---|---|---|
| **Essential** (not switchable) | Service-worker asset cache; security headers. No user content. | — (required for the installed app to function) |
| **Preferences** | Settings, theme choice + vars, custom themes | `calc.settings`, `calc.theme`, `calc.theme.vars`, `PUT /api/settings`, `POST /api/themes`, `POST /api/themes/import` |
| **History & recovery** | Calculations, snapshots, offline queue | `calc.recovery`, `calc.history.queue`, `POST /api/history`, `POST /api/recovery` |
| **Background images** | Uploaded image files | `POST /api/images` (+ `calc.background` pointer) |

The consent record itself (`calc.consent.v1`) is always stored — it is the
only way the app can keep honoring your choice (see PRIVACY.md §5).

## 2. The banner

- Shows once per browser profile after the app loads, until you decide.
  Re-opens via **Settings → Privacy & Security → Re-ask (reset choice)**.
- **"Reject all" is exactly as prominent and exactly as easy as "Accept
  all"** — one click each (GDPR Art. 7(3) "without detriment"; ePrivacy;
  LGPD; PIPL).
- **Customize** reveals per-category switches with plain-language
  descriptions; **Save my choices** persists exactly what you set.
- The banner states the detected regime and the law being honored.
- It never blocks using the calculator (non-modal, keyboard-accessible,
  `role="region"`).

## 3. Regime matrix

Region is detected **offline** from `Intl.DateTimeFormat().resolvedOptions().timeZone`
and `navigator.language` — no GeoIP, no external calls. Exact timezone hits
win; then language; then a broad `Europe/` prefix; unknown regions fall back
to **the strictest rule (opt-in)**.

| Regime | Law applied | Default before any choice | Banner mode |
|---|---|---|---|
| gdpr-eu | GDPR 2016/679 + ePrivacy 2002/58/EC | All optional storage OFF | opt-in |
| gdpr-uk | UK GDPR + Data Protection Act 2018 | All optional storage OFF | opt-in |
| ccpa-us (California and US Pacific) | CCPA as amended by CPRA | Notice; storage ON until you switch it off (nothing is sold or shared — there is nothing to opt out of) | opt-out-notice |
| lgpd-br | LGPD 13.709/2018 | All optional storage OFF | opt-in |
| pipeda-ca | PIPEDA | Notice; ON until reversed | opt-out-notice |
| apppi-jp | APPI | Notice; ON until reversed | opt-out-notice |
| pipl-cn | PIPL | All optional storage OFF | opt-in |
| privacy-act-au | Privacy Act 1988 (APPs) | Notice; ON until reversed | opt-out-notice |
| nlo-ch | Swiss nLPD/DPO (rev. 2023) | All optional storage OFF | opt-in |
| general-strict (everywhere else) | Strictest-common-denominator | All optional storage OFF | opt-in |

Design decision: **undecided + opt-in regime ⇒ nothing optional is written,
anywhere.** The app still works; you just get no persistence until you allow
it. This is implemented at the write sites themselves, not in the UI only —
the enforcement points are listed in §4.

## 4. Enforcement — where the gates live (auditable)

| Surface | File | Gate |
|---|---|---|
| Settings save | `src/hooks/useSettings.tsx` → `save()` | returns after in-memory update; skips `localStorage` + `PUT /api/settings` when Preferences off. Deletion (`reset`) is NEVER gated — the erasure right must always work |
| Theme persistence | `src/hooks/useThemes.ts` → `applyThemeToDocument(…, allowPersist)` | theme applies for the session; no `localStorage` write when Preferences off |
| Custom theme create/import | `ThemeEditor.save()`, `ThemeImporter.doImport()` | blocked with an explanatory toast when Preferences off |
| History + recovery snapshot | `src/context/CalculatorContext.tsx` | no `localStorage` snapshot, no `/api/recovery` POST, no `/api/history` POST when History off |
| Background image upload | `BackgroundImagesCategory.onUpload()` | blocked with an explanatory toast when Backgrounds off |

## 5. In-app transparency surfaces

- **Consent banner** (first run): category descriptions, regime, law.
- **Settings → Privacy & Security**: consent status + per-category switches,
  complete data inventory, your rights under the current regime (dynamic),
  Export all data (JSON), Delete all my data (one click), and the technical
  safeguards list.
- **Settings → About** (v1.1.1): MIT license text, the full third-party
  software inventory with licenses and upstream links, the no-warranty
  disclaimer, and links to every shipped legal document (served from
  `/legal/…` inside the app — no internet needed).
- **PRIVACY.md**, **COMPLIANCE.md**, **THIRD_PARTY_NOTICES.md**, **TERMS.md**,
  **ACCESSIBILITY.md** and **SECURITY.md** ship with the app (in-app under
  Settings → About → Legal & Compliance Documents, and as files in the
  source archive and the AppImage documentation directory).

## 6. "Delete all my data" — what it removes

`POST /api/privacy/purge` (requires `{ "confirm": true }` + Origin check)
removes from the local DB and disk:

- all calculation history (`CalculationHistory`)
- all recovery snapshots (`RecoverySnapshot`)
- all uploaded background images — rows **and files**
- all custom themes (`Theme` where `isBuiltIn = false`; built-ins stay, they
  contain no user data)
- the stored settings row (settings revert to defaults)

then the client clears `calc.settings`, `calc.theme`, `calc.theme.vars`,
`calc.recovery`, `calc.history.queue`, `calc.background` and reloads. The
consent record is intentionally kept (PRIVACY.md §5); "Re-ask" erases it on
demand.

## 7. Verification

- `src/lib/__tests__/consent.test.ts` — 19 unit tests: regime detection
  (incl. priority: timezone > language, EU-visitor-in-Brazil case), opt-in
  vs opt-out defaults, accept/reject, storage round-trip, corrupt/private
  -mode handling.
- `src/lib/__tests__/notices.test.ts` — 7 unit tests (v1.1.1): every
  package.json dependency is disclosed in the third-party inventory, all
  entries carry a license + https upstream link, the asked-about
  not-used list (Electron, jQuery, Bootstrap, Vite, Sass, anime.js,
  Animate.css) is pinned, and the MIT license text is shipped intact.
- The AppImage pipeline's stage 2b loads the app in a real headless Chromium
  and fails on ANY console error or page error, checks the banner flow, and
  measures button-press latency.
- 202 vitest tests total; typecheck clean.

## 7a. Compliance coverage map

Every compliance area, and exactly where it is implemented and documented:

| Area | In-app surface | Document |
|---|---|---|
| Privacy / data protection (all regimes) | Settings → Privacy & Security; consent banner | PRIVACY.md |
| Cookies & local storage consent | Consent banner; Settings → Privacy & Security | COMPLIANCE.md §1–4 |
| Regional regimes (GDPR, UK GDPR, CCPA/CPRA, LGPD, PIPEDA, APPI, PIPL, AU Privacy Act, Swiss nLPD, strict fallback) | Banner mode + defaults per region | COMPLIANCE.md §3 |
| Data subject rights (access, portability, rectification, erasure, restriction, withdrawal) | Export JSON; Delete all my data; per-category switches | PRIVACY.md §6; COMPLIANCE.md §6 |
| Children / COPPA | — (nothing collected from anyone) | PRIVACY.md §7 |
| Third-party software disclosure | Settings → About → Third-Party Software | THIRD_PARTY_NOTICES.md |
| Warranty disclaimer / terms of use | Settings → About (disclaimer + links) | TERMS.md |
| Accessibility (WCAG 2.2 AA / EN 301 549 / ADA / EAA…) | Settings → Accessibility | ACCESSIBILITY.md |
| Security disclosure & controls | Settings → Privacy & Security (safeguards list) | SECURITY.md |
| Software license (MIT) | Settings → About → License | LICENSE |
| Trademark attribution | — | THIRD_PARTY_NOTICES.md §6 |
| Export control | — | TERMS.md §7 |
| Change history / notice of changes | — (release notes) | CHANGELOG.md |

## 8. Not legal advice

This system implements widely-recognized requirements of the regimes listed.
It is engineering, not legal counsel; for jurisdiction-specific obligations
consult a qualified lawyer.
