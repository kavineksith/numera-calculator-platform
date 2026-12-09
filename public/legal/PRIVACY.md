# Numera Calculator — Privacy Policy

**Version:** 1.1.1 · **Effective:** 2026-12-09 · **Applies to:** Numera Calculator Platform v1.1.1 (AppImage and source builds)

> **Plain-language summary:** Numera is a local-first application. It runs a
> server on your own machine (`127.0.0.1`), it contains **no analytics, no
> advertising, no tracking, and no third-party requests, services or
> content**. Nothing you type or calculate is ever sent off your device. The
> only data that can exist is the data you see in Settings → Privacy &
> Security, stored on your own disk, and you can export or delete all of it
> with one click. (The open-source libraries Numera itself is *built from*
> are a different matter — they are fully disclosed, with licenses and
> upstream links, in THIRD_PARTY_NOTICES.md.)

---

## 1. Who is responsible?

Numera is a **single-user, local application**. There is no controller in the
classic sense because no organization processes your data — you run the
entire system yourself. The application is the mechanism; you are the only
person with access. This is the strongest possible privacy position: the data
controller, the data subject and the processor are the same person, on the
same machine.

## 2. What data can be collected — complete inventory

Nothing is collected silently. Every item below is visible to you, stored
only on your machine, and gated by your consent choices (see COMPLIANCE.md).

| # | Data | Exactly what it contains | Where it lives (default install) | Written only when | Purpose |
|---|------|--------------------------|----------------------------------|-------------------|---------|
| 1 | Calculation history | Expression you typed, computed result, mode (standard/scientific/advanced), angle unit, optional star flag, timestamp | `~/.local/share/numera/numera.db` (SQLite table `CalculationHistory`) | "History & recovery" consent **and** auto-save setting are ON | Let you search, reuse and audit past calculations |
| 2 | Recovery snapshot | Last expression, result, mode, angle unit, memory register, timestamp | Same DB (`RecoverySnapshot`) + browser `localStorage["calc.recovery"]` | "History & recovery" consent ON | Resume exactly where you were after a crash/refresh |
| 3 | Settings / preferences | Angle unit, default mode, precision, display options, audio options, accessibility options | Same DB (`UserPreference` key `settings`) + `localStorage["calc.settings"]` | "Preferences" consent ON | Remember how you like the calculator |
| 4 | Theme choice | Which theme is active + its CSS variables | `localStorage["calc.theme"]`, `localStorage["calc.theme.vars"]` | "Preferences" consent ON | No theme flash on reload |
| 5 | Custom themes | Theme name, colors, sizing, fonts (Zod-validated JSON; never executed) | Same DB (`Theme`, `isBuiltIn = false`) | "Preferences" consent ON | Your own visual styles |
| 6 | Background images | Image files you upload (PNG/JPEG/WebP/GIF; magic-byte validated; ≤5 MB; ≤4000 px) | `~/.local/share/numera/storage/uploads/` + DB row (`UploadedImage`) | "Background images" consent ON | Page background feature |
| 7 | Offline queue (transient) | History entries that failed to send while offline, capped at 200 | `localStorage["calc.history.queue"]` | "History & recovery" consent ON | Sync later; drained automatically |
| 8 | Consent record | Your accept/reject choices, timestamp, detected region | `localStorage["calc.consent.v1"]` | Always (see §5) | Honoring your choice on the next launch |
| 9 | Service-worker cache | The app's own static assets (HTML/JS/CSS/icons) — **never user content** | Browser cache storage | Always (essential) | Offline support; auto-drops on version bump |

**What does NOT exist anywhere in this application:** analytics, telemetry,
crash reporters, advertising IDs, fingerprinting, session recording, login
accounts, cookies set by the server, and any outbound request to a third
party. The server binds to `127.0.0.1` only. You can verify this with any
network monitor — total outbound third-party traffic is zero by construction.
The third-party **software** Numera is built from (React, Next.js, Prisma,
libvips and friends — all running locally, none of them making requests) is
inventoried in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## 3. How your data is used

1. **Calculation.** Expressions are evaluated by a pure TypeScript engine
   **in your browser**. Evaluation never touches the network.
2. **History.** If (and only if) you allow it, each evaluated result is also
   POSTed to the local server, which stores it in the local SQLite DB so the
   history panel can search/filter it.
3. **Recovery.** Your current state is snapshotted locally (debounced 2.5 s)
   so a refresh or crash loses nothing.
4. **Nothing else.** There is no other use. No profiling, no automated
   decision-making, no sharing, no sale.

## 4. Legal bases (where consent applies)

- **Voluntary, specific, informed consent** (GDPR Art. 6(1)(a) + Art. 7;
  ePrivacy Arts. 5(3); LGPD Art. 7(I); PIPL 个人同意) for the three optional
  storage categories. Withdrawable at any time in Settings → Privacy &
  Security or via the banner's re-ask.
- **Legitimate interest / necessity** for the essential category only (the
  service worker and security headers — they contain no user content and the
  installed app cannot function without them).

## 5. Retention

- Optional data: **retained until you delete it** — there is no auto-expiry.
  "Delete all my data" (Settings → Privacy & Security) permanently removes
  items 1–7 of §2 and reloads the app with defaults.
- **The consent record (§2 item 8) is kept even after "delete all".** It is
  the record of your own choice; deleting it would immediately re-show the
  banner, and keeping it is what lets the app honor your decision (GDPR
  Art. 17(3)(b) — retention necessary for the purpose of the processing).
  You can still erase it manually (localStorage `calc.consent.v1`) or via
  "Re-ask (reset choice)", which intentionally re-shows the banner.
- Service-worker cache: dropped automatically on every app update.

## 6. Your rights — how to exercise them in this app

Every regime's rights are shown dynamically in Settings → Privacy & Security
based on your detected region. The in-app controls:

| Right | How |
|-------|-----|
| Access / portability | **Export all data (JSON)** — downloads history + themes in machine-readable form |
| Rectification | Re-import an edited export file (Import & Export), or just change the setting |
| Erasure | **Delete all my data** — wipes history, snapshots, uploaded images (files included), custom themes and settings |
| Restriction / objection | Turn any storage category off; the calculator keeps working identically |
| Withdraw consent | Any time — banner re-ask or the switches in Settings |
| Complaint | As this app processes nothing outside your device, there is no supervisory authority to complain to; the enforcement is technical and immediate |

## 7. Children

Numera is a general-purpose calculator, not directed at children, and it
collects nothing from anyone. No age-gating is needed because there is no
data collection to gate.

## 8. Security

- Server binds to `127.0.0.1` only; unreachable from other machines.
- CSP: `default-src 'self'` (+ Next.js-required `'unsafe-inline'` for
  scripts/styles); no `'unsafe-eval'` — the math engine is a real parser,
  never `eval`.
- All `/api/*` routes: Origin validation, per-client rate limits
  (300 reads/min, 120 writes/min; health exempt).
- Uploads: magic-byte validation, dimension/size caps, stored outside the
  web root, path-traversal guards.
- Theme import: Zod schema validation only — imported JSON is never executed.
- Destructive endpoints require an explicit `{ "confirm": true }` body in
  addition to Origin checks.

## 9. Changes to this policy

The app ships its own policy. Updates appear in the app's release notes
(CHANGELOG), in the source archive (`PRIVACY.md`, `COMPLIANCE.md`,
`TERMS.md`, `THIRD_PARTY_NOTICES.md`, `ACCESSIBILITY.md`), and in-app under
Settings → About → Legal & Compliance Documents (served offline from
`/legal/…`). Material changes re-ask for consent where required.

## 10. Not legal advice

This policy and the consent system implement widely-recognized requirements
of the major data-protection regimes. It is engineering, not legal counsel;
for jurisdiction-specific obligations consult a qualified lawyer.
