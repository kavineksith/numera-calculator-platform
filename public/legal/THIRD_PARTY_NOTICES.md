# Numera Calculator — Third-Party Software Notices

**Version:** 1.1.1 · **Effective:** 2026-12-09 · **Applies to:** Numera Calculator
Platform v1.1.1 (AppImage and source builds)

This document is the complete, honest inventory of every third-party
component involved in developing, building, verifying and running Numera —
what ships inside the application, what merely builds it, what people often
*assume* is inside but is not, and who to contact for each of them.

It is also mirrored in the application itself: **Settings → About →
Third-Party Software**.

---

## 0. Important notice — read this first

> **Numera bundles and uses the open-source components listed below. These
> components are the property of their respective authors and projects, and
> are governed by their own licenses — not by Numera's license.**
>
> **Numera's authors do not own, operate, endorse, guarantee or warrant any
> third-party component, and take no responsibility for their behavior,
> availability, security or fitness for any purpose.** Numera is not
> affiliated with, sponsored by, or endorsed by any of the projects named
> in this document.
>
> **For any question, bug, security issue, license question or complaint
> concerning a listed component, contact that project directly** through
> the website linked in its row. Numera's authors have no insight into or
> control over how third-party projects work, ship, or respond — you will
> need their own websites and documentation.
>
> If a third-party license requires a notice, that notice is this document.

## 0.1 Numera's own license

Numera Calculator itself is released under the **MIT License** — see the
[`LICENSE`](./LICENSE) file (full text also shown in-app under Settings →
About → License).

```
MIT License

Copyright (c) 2026 Kavin Eksith

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 1. Application libraries — bundled into the running app

Compiled into the application you run. Their code executes on your machine;
**none of them makes a network request** (see PRIVACY.md).

Versions below are the exact versions pinned by the release lockfile
(`bun.lock`). The Radix UI primitives are listed as one row; they are ten
separate packages, all MIT-licensed from the same project.

| Component | Version | License | Upstream (contact here) | Role in Numera |
|---|---|---|---|---|
| React | 19.3.1 | MIT | https://react.dev — Meta Platforms, Inc. and affiliates | UI runtime |
| React DOM | 19.3.1 | MIT | https://react.dev — Meta Platforms, Inc. and affiliates | UI renderer |
| Next.js | 16.5.1 | MIT | https://nextjs.org — Vercel, Inc. | Application framework + local server |
| Radix UI primitives (react-accordion, react-dialog, react-dropdown-menu, react-label, react-scroll-area, react-select, react-slider, react-slot, react-switch, react-tabs) | 1.2–2.2 | MIT | https://radix-ui.com/primitives — WorkOS, Inc. | Accessible UI primitives |
| sonner | 2.0.8 | MIT | https://sonner.emilkowal.ski — Emil Kowalski | Toast notifications |
| next-themes | 0.4.6 | MIT | https://github.com/pacocoursey/next-themes — Paco | Light/dark mode |
| lucide-react | 0.525.0 | ISC | https://lucide.dev — Lucide contributors | Icon set |
| class-variance-authority | 0.7.1 | Apache-2.0 | https://cva.style — Joe Bell | Variant styling |
| clsx | 2.1.1 | MIT | https://github.com/lukeed/clsx — Luke Edwards | Class-name helper |
| tailwind-merge | 3.7.3 | MIT | https://github.com/dcastil/tailwind-merge — Dany Castillo | Class conflict resolution |
| decimal.js | 10.6.0 | MIT | https://github.com/MikeMcl/decimal.js — Mike Mclaughlin | Arbitrary-precision arithmetic |
| zod | 4.6.7 | MIT | https://zod.dev — Colin McDonnell | Payload validation (server-side) |
| @prisma/client | 6.19.3 | Apache-2.0 | https://www.prisma.io — Prisma ORM contributors | Database access layer |
| Next.js runtime companions (styled-jsx, @swc/helpers, @next/env, semver, detect-libc, client-only) | per Next.js 16.5.1 | MIT / Apache-2.0 / ISC | https://nextjs.org — Vercel, Inc. | Next.js's own runtime dependencies, shipped unmodified |
| sharp | 0.34.5 **and** Next.js's internal copy 0.35.6 | Apache-2.0 | https://sharp.pixelplumbing.com — Lovell Fuller | Background-image processing (Numera's dependency) + Next.js image optimization (its own bundled copy) — both unmodified upstream builds |

The full transitive dependency graph (scheduler, react-remove-scroll,
@floating-ui, etc.) is pinned in `bun.lock` in the source archive; every
direct dependency of the application is disclosed above, and the licenses
of transitive packages ship in their respective npm archives in the source
tree.

## 2. Native components — inside the AppImage

Pre-compiled binaries that ship next to the application code in
`Numera-Calculator-1.1.1-x86_64.AppImage`.

| Component | Version | License | Upstream (contact here) | Role |
|---|---|---|---|---|
| Node.js | 22.20.0 LTS | MIT-style (Node.js license) | https://nodejs.org — Node.js contributors / OpenJS Foundation | JavaScript runtime |
| Prisma Query Engine (`libquery_engine-debian-openssl-3.0.x.so.node`) | 6.19.3 | Apache-2.0 | https://github.com/prisma/prisma-engines — Prisma | Native database engine (Rust) |
| SQLite | 3.x (compiled into the Prisma engine) | Public Domain | https://www.sqlite.org — Hipp, Wyrick & Company | Embedded database engine |
| @img/sharp-linux-x64 | 0.34.5 | Apache-2.0 | https://sharp.pixelplumbing.com | Native sharp binding (Linux x64; Next.js's nested copy 0.35.6 also ships) |
| @img/sharp-libvips-linux-x64 | 1.2.4 (libvips 8.17.3) + Next's copy (libvips 8.18.8) | **LGPL-3.0-or-later** | https://github.com/lovell/sharp-libvips | Pre-built libvips + image codecs |
| AppImage runtime (type 2) | continuous | MIT | https://github.com/AppImage/type2-runtime — AppImage project | Self-mounting launcher |

### 2.1 Node.js bundled components

Node.js itself bundles further components, each under its own license —
V8 (BSD-3-Clause), libuv (MIT), OpenSSL (Apache-2.0), zlib (zlib license),
c-ares (MIT), ICU (ICU license), undici (MIT), acorn (MIT), brotli (MIT)
and others. **The complete, authoritative list ships inside the AppImage**
at `/usr/share/doc/numera/NODE_JS_LICENSE` and is published at
https://nodejs.org/en/legal.

### 2.2 libvips LGPL compliance

The image-processing stack (`@img/sharp-libvips-linux-x64`) is distributed
under **LGPL-3.0-or-later**. Two copies ship: Numera's direct dependency
(libvips 8.17.3) and Next.js's internal image-optimizer copy (libvips
8.18.8). Together they bundle libvips and its codec libraries — glib
2.86.1, libpng 1.6.50, mozjpeg, libwebp 1.6.0, libtiff 4.7.1, librsvg
2.61.2, cairo 1.18.4, pango 1.57.0, harfbuzz 12.1.0, freetype 2.14.1,
lcms 2.17, aom 3.13.1, libheif 1.20.2, imagequant 2.4.1, libspng 0.7.4,
highway 1.3.0, cgif 0.5.0, libexif 0.6.25, expat 2.7.3, fontconfig 2.17.1,
fribidi 1.0.16, pixman 0.46.4, libxml2 2.15.1 and zlib-ng 2.2.5 (versions
listed are from Numera's copy; Next.js's nested copy ships its own
equivalent set — libvips 8.18.8, glib 2.91.0, libpng 1.6.59, libtiff 4.7.2,
libheif 1.23.7, …) — each under its own license, all compatible with the
aggregate LGPL distribution.

In keeping with LGPL §4/§6: the **exact sources and build scripts used to
produce these prebuilt binaries are published by the sharp project** at
https://github.com/lovell/sharp-libvips, and libvips sources at
https://github.com/libvips/libvips. Numera distributes these binaries
unmodified, as published by the sharp project, and does not statically
relink or modify them.

## 3. Build, test & development tools — NOT shipped

These tools build and verify Numera. **None of them is present in the
AppImage, and none executes on your machine when you use the application.**

| Tool | Version | License | Upstream (contact here) | Role |
|---|---|---|---|---|
| TypeScript | 5.9.3 | Apache-2.0 | https://www.typescriptlang.org — Microsoft | Compile-time type checking |
| Tailwind CSS + @tailwindcss/postcss | 4.3.5 | MIT | https://tailwindcss.com — Tailwind Labs | CSS compiler (compiled away at build time) |
| tw-animate-css | 1.4.0 | MIT | https://github.com/Wombosvideo/tw-animate-css | Animation utility classes (only used classes end up in the CSS) |
| ESLint + eslint-config-next | 9.39.5 / 16.5.1 | MIT | https://eslint.org / https://nextjs.org | Static analysis |
| Vitest | 5.1.2 | MIT | https://vitest.dev — VoidZero | Unit/regression test runner (200 tests) |
| Prisma (CLI) | 6.19.3 | Apache-2.0 | https://www.prisma.io | Database schema tooling at build time |
| Bun (+ bun-types) | 1.3.x | MIT | https://bun.com — Oven | Package manager / dev runtime (development machines only) |
| React type definitions (@types/react, @types/react-dom) | 19.3.x | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped | TypeScript types — compile-time only |
| appimagetool | continuous | MIT | https://github.com/AppImage/appimagetool — AppImage project | Builds the AppImage archive |
| Headless Chromium (agent-browser QA driver) | QA tooling | BSD-3-Clause + Chromium | https://www.chromium.org — The Chromium Authors | Automated end-to-end verification of every release — never shipped |

## 4. Explicitly NOT used in Numera

These are frequently asked about. None of them is part of Numera in any
form — not as a dependency, not bundled, not loaded at runtime. The right
column shows what Numera uses instead.

| NOT used | Numera uses instead |
|---|---|
| **Electron** | A self-contained Linux AppImage with a bundled Node.js runtime; your own default browser renders the UI |
| **jQuery** | React 19 (declarative UI, direct DOM through React) |
| **Bootstrap / Bootstrap Icons** | Tailwind CSS 4 + shadcn/ui components + Lucide icons |
| **Vite (or a hand-rolled webpack config)** | The Next.js 16 built-in build pipeline |
| **Sass / SCSS** | Tailwind CSS 4 + CSS custom properties |
| **anime.js** | CSS transitions only (chosen cheap properties; see CHANGELOG 1.1.0) |
| **Animate.css** | tw-animate-css utilities (Tailwind) |
| **Google Fonts / any webfont CDN** | Your operating system's font stack — no fonts are downloaded or bundled |
| **Google Analytics / any analytics, telemetry or crash reporter** | Nothing. Zero telemetry by design (PRIVACY.md) |

## 5. System components Numera relies on at runtime

These belong to your operating system and remain under your OS vendor's
terms; Numera never modifies them:

- **Your Linux kernel** — mounts the AppImage's SquashFS filesystem when
  you launch it.
- **glibc (GNU C Library)** — the standard C runtime used by Node.js and
  the native engines.
- **XDG desktop tools (`xdg-open`)** — the launcher asks your desktop to
  open your default web browser.
- **Your web browser** — any modern browser renders the UI; Numera works
  with the engine you choose.
- **Your operating system's fonts** — the UI uses the system font stack.

## 6. Trademarks

Product names, logos and brands mentioned in this document (Node.js,
React, Next.js, Prisma, SQLite, Tailwind CSS, AppImage, Chromium, Linux,
and others) are trademarks of their respective owners, used here for
identification and attribution only. Their use does not imply affiliation
with, or endorsement by, those owners.

## 7. Source availability & verification

- The **complete Numera source archive** (including `bun.lock`, which pins
  every dependency to an exact version and integrity hash) is distributed
  alongside the AppImage.
- Each AppImage release carries a SHA-256 checksum file; verify before
  running (see the release README).
- Third-party sources are available from each project's linked repository.
  For LGPL components, §2.2 lists the exact source locations.

## 8. Not legal advice

This inventory is engineering documentation prepared with care, but it is
not legal advice. For a definitive read of any license, use the license
text published by the upstream project linked in its row; for
jurisdiction-specific obligations consult a qualified lawyer.
