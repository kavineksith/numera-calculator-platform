# Numera Calculator — Accessibility Statement

**Version:** 1.1.1 · **Effective:** 2026-12-09

Numera is committed to being usable by everyone, including people with
disabilities. This statement explains the accessibility features built
into the application, the standards we target, known limitations, and how
to give feedback.

---

## 1. Conformance target

Numera aims to conform to **WCAG 2.2 Level AA** (the current W3C
recommendation), which is the reference standard for the accessibility
laws and regulations listed in §4.

Conformance is a design goal continuously verified during development
(keyboard-operability and focus checks are part of the release checklist,
and every release passes an automated headless-browser pass that fails on
console/page errors and verifies keyboard-driven calculation).

## 2. Accessibility features in Numera

**Operation**
- Full **keyboard operability**: every control — buttons, mode tabs,
  settings dialog, history panel, theme editor — is reachable and
  operable by keyboard; scientific functions are documented in Settings →
  Keyboard Shortcuts.
- **44 px minimum touch/click targets** for calculator buttons.
- **Visible focus indicators** on all interactive elements.

**Perception**
- **Semantic HTML structure** (`main`, `header`, `nav`, `section`,
  headings) for screen-reader navigation.
- **`aria-label` on every interactive element**, including the full
  scientific button grid (symbols like `logₙ` carry human-readable
  labels).
- **Exactly one polite ARIA live region** announcing results and errors —
  never duplicate or chattering regions.
- **Spoken results (TTS)** with configurable voice, rate, volume and
  language (Settings → Audio).
- **High-contrast theme** and a dedicated **large-text mode**
  (Settings → Accessibility), applied document-wide via accessibility
  attributes — not by zoom hacks.
- Ten built-in themes including **OLED Black** and **High Contrast** for
  low-vision and light-sensitivity needs.

**Motion & timing**
- **Reduced-motion setting** (in-app) and **automatic respect of the
  operating-system `prefers-reduced-motion` preference** (v1.1.1: enforced
  globally in CSS — all non-essential animation is disabled when the user
  asks for it).
- No time-limited interactions anywhere in the application; no content
  auto-refreshes or relocates focus.

**Tolerance**
- No drag-only interactions; no pointer-gesture-only functions.
- Errors are announced in words (e.g. "Division by zero"), never as bare
  codes.

## 3. Known limitations

- Numera renders inside your **web browser**; its accessibility therefore
  also depends on the browser and assistive technology you pair it with.
  Known engine differences (e.g. live-region timing in some screen
  readers) are outside Numera's control.
- The **theme editor color pickers** operate on native color inputs;
  users who cannot distinguish colors can still use every other feature
  and every built-in theme, but cannot visually verify a custom theme's
  contrast.
- Older browsers without ARIA 1.2 support may announce dialogs less
  precisely.

## 4. Standards & regulations this statement maps to

The WCAG 2.2 AA target is the technical reference used by the following
regimes (this mapping is informational, not a certification):

| Regime | Instrument |
|---|---|
| European Union | European Accessibility Act (Directive 2019/882); EN 301 549 |
| United States | Americans with Disabilities Act (ADA) Titles II/III; Section 508 of the Rehabilitation Act (uses WCAG) |
| Canada | Accessible Canada Act / CAEM 2030-02 |
| United Kingdom | Equality Act 2010 |
| Australia | Disability Discrimination Act 1992 |
| International | ISO/IEC 40500 (WCAG 2.0) family |

## 5. Feedback

Accessibility problems are treated as defects. If you encounter a barrier
that prevents you from using Numera, please report it via the project's
issue channel (source archive) or the contact listed in the README of your
distribution package, describing: the assistive technology and browser you
use, the operation you attempted, and what happened instead.

## 6. Not legal advice

This statement describes implemented engineering measures and the
standards they target. It is not a legal certification; statutory
compliance determinations depend on your jurisdiction and deployment
context — consult a qualified advisor where required.
