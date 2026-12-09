// src/lib/notices.ts
// Third-party software inventory — the single source of truth rendered by
// Settings → About and mirrored in THIRD_PARTY_NOTICES.md.
//
// kept-in-sync guarantees (enforced by src/lib/__tests__/notices.test.ts):
//   1. Every dependency declared in package.json appears in a group below.
//   2. Every entry carries a name, an exact version, an SPDX license id and
//      an https upstream URL.
//   3. The "explicitly not used" list covers the libraries users most often
//      ask about (Electron, jQuery, Bootstrap, Vite, Sass, anime.js …).
//
// Versions below are the exact versions pinned by bun.lock at release time.

export interface ThirdPartyEntry {
  /** Display name. */
  name: string;
  /** Exact shipped/pinned version. */
  version: string;
  /** SPDX identifier (or short license name for non-SPDX components). */
  license: string;
  /** Upstream project page — where to report issues and read the license. */
  url: string;
  /** One-line role in Numera. */
  note: string;
}

export interface ThirdPartyGroup {
  id: string;
  label: string;
  description: string;
  /** true = the component ships inside the application/AppImage. */
  shipped: boolean;
  entries: ThirdPartyEntry[];
}

/** Numera's own license. */
export const NUMERA_LICENSE = {
  name: "MIT License",
  spdx: "MIT",
  url: "https://opensource.org/license/mit",
  copyrightLine: "Copyright (c) 2026 Kavin Eksith",
  summary:
    "Numera is free software, released under the MIT License. You may use, copy, modify and redistribute it, provided the copyright notice is preserved.",
  fullText: `MIT License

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
SOFTWARE.`,
} as const;

/** Shown above the inventory in the UI and repeated in THIRD_PARTY_NOTICES.md. */
export const NOTICES_DISCLAIMER =
  "Numera bundles the open-source components listed below. They are provided " +
  "by their respective projects under their own licenses. Numera's authors do " +
  "not own, endorse, guarantee or warrant any of them — for questions, bugs, " +
  "security issues or license texts, contact the upstream projects via the " +
  "linked websites. The complete inventory, including the full legal text and " +
  "the list of components that do NOT ship, is in THIRD_PARTY_NOTICES.md.";

/** Components users often ask about that are NOT part of Numera. */
export const NOT_USED_LIST: { name: string; instead: string }[] = [
  { name: "Electron", instead: "Ships as a self-contained AppImage with bundled Node.js" },
  { name: "jQuery", instead: "React 19 (no DOM-mutation libraries)" },
  { name: "Bootstrap / Bootstrap Icons", instead: "Tailwind CSS 4 + shadcn/ui + Lucide icons" },
  { name: "Vite / webpack config", instead: "Next.js 16 built-in build pipeline" },
  { name: "Sass / SCSS", instead: "Tailwind CSS 4 + CSS custom properties" },
  { name: "anime.js", instead: "CSS transitions only (cheap, GPU-friendly)" },
  { name: "Animate.css", instead: "tw-animate-css utilities (Tailwind)" },
  { name: "Google Fonts / webfont CDNs", instead: "Your operating system's font stack" },
  { name: "Google Analytics / any tracker", instead: "Nothing — zero telemetry by design" },
];

export const THIRD_PARTY_GROUPS: ThirdPartyGroup[] = [
  {
    id: "app",
    label: "Application libraries (bundled)",
    description:
      "Compiled into the application you run. Their code executes on your " +
      "machine; none of them makes a network request.",
    shipped: true,
    entries: [
      { name: "React", version: "19.3.1", license: "MIT", url: "https://react.dev", note: "UI runtime" },
      { name: "React DOM", version: "19.3.1", license: "MIT", url: "https://react.dev", note: "UI renderer" },
      { name: "Next.js", version: "16.5.1", license: "MIT", url: "https://nextjs.org", note: "Application framework + local server" },
      { name: "Radix UI (10 packages)", version: "1.2–2.2", license: "MIT", url: "https://radix-ui.com/primitives", note: "Accessible dialog/switch/select/slider/tabs primitives" },
      { name: "sonner", version: "2.0.8", license: "MIT", url: "https://sonner.emilkowal.ski", note: "Toast notifications" },
      { name: "next-themes", version: "0.4.6", license: "MIT", url: "https://github.com/pacocoursey/next-themes", note: "Light/dark mode" },
      { name: "lucide-react", version: "0.525.0", license: "ISC", url: "https://lucide.dev", note: "Icon set" },
      { name: "class-variance-authority", version: "0.7.1", license: "Apache-2.0", url: "https://cva.style", note: "Button/variant styling" },
      { name: "clsx", version: "2.1.1", license: "MIT", url: "https://github.com/lukeed/clsx", note: "Class-name helper" },
      { name: "tailwind-merge", version: "3.7.3", license: "MIT", url: "https://github.com/dcastil/tailwind-merge", note: "Class-name conflict resolution" },
      { name: "decimal.js", version: "10.6.0", license: "MIT", url: "https://github.com/MikeMcl/decimal.js", note: "Arbitrary-precision arithmetic" },
      { name: "zod", version: "4.6.7", license: "MIT", url: "https://zod.dev", note: "Payload validation (server-side)" },
      { name: "@prisma/client", version: "6.19.3", license: "Apache-2.0", url: "https://www.prisma.io", note: "Database access layer" },
      { name: "Next.js runtime companions (styled-jsx, @swc/helpers, @next/env, semver, detect-libc, client-only)", version: "per Next.js 16.5.1", license: "MIT / Apache-2.0 / ISC", url: "https://nextjs.org", note: "Next.js's own runtime dependencies, shipped unmodified as traced by the build" },
      { name: "sharp", version: "0.34.5 (+ Next.js's internal copy 0.35.6)", license: "Apache-2.0", url: "https://sharp.pixelplumbing.com", note: "Background-image processing; Next.js additionally bundles its own sharp for image optimization — both are unmodified upstream builds" },
    ],
  },
  {
    id: "native",
    label: "Native components (inside the AppImage)",
    description:
      "Pre-compiled binaries that ship inside the Numera AppImage alongside " +
      "the application code.",
    shipped: true,
    entries: [
      { name: "Node.js", version: "22.20.0 (LTS)", license: "MIT-style (Node.js license)", url: "https://nodejs.org", note: "JavaScript runtime; bundles V8, libuv, OpenSSL, zlib, c-ares, ICU — full license text ships in the AppImage at /usr/share/doc/numera/NODE_JS_LICENSE" },
      { name: "Prisma Query Engine", version: "6.19.3", license: "Apache-2.0", url: "https://github.com/prisma/prisma-engines", note: "Rust native database engine (libquery_engine)" },
      { name: "SQLite", version: "3.x (embedded in the Prisma engine)", license: "Public Domain", url: "https://www.sqlite.org", note: "Embedded database engine" },
      { name: "@img/sharp-linux-x64", version: "0.34.5", license: "Apache-2.0", url: "https://sharp.pixelplumbing.com", note: "Native sharp binding for Linux x64" },
      { name: "@img/sharp-libvips-linux-x64", version: "1.2.4 (libvips 8.17.3) + Next's copy 1.3.5 (libvips 8.18.8)", license: "LGPL-3.0-or-later", url: "https://github.com/lovell/sharp-libvips", note: "Pre-built libvips + image codecs (glib, libpng, mozjpeg, libwebp, libtiff, librsvg, freetype, lcms2, …); the sharp project publishes the exact sources and build scripts at the linked repository" },
      { name: "AppImage runtime (type 2)", version: "continuous (2024+)", license: "MIT", url: "https://github.com/AppImage/type2-runtime", note: "Self-mounting launcher embedded in every AppImage" },
    ],
  },
  {
    id: "build",
    label: "Build, test & development tools (NOT shipped)",
    description:
      "Used to build and verify Numera. None of these are present in the " +
      "AppImage or execute on your machine at runtime.",
    shipped: false,
    entries: [
      { name: "TypeScript", version: "5.9.3", license: "Apache-2.0", url: "https://www.typescriptlang.org", note: "Type checking at build time" },
      { name: "Tailwind CSS", version: "4.3.5", license: "MIT", url: "https://tailwindcss.com", note: "CSS compiler — styles are compiled away at build time" },
      { name: "tw-animate-css", version: "1.4.0", license: "MIT", url: "https://github.com/Wombosvideo/tw-animate-css", note: "Animation utility classes (only the used classes end up in the CSS)" },
      { name: "ESLint + eslint-config-next", version: "9.39.5 / 16.5.1", license: "MIT", url: "https://eslint.org", note: "Static analysis" },
      { name: "Vitest", version: "5.1.2", license: "MIT", url: "https://vitest.dev", note: "Unit/regression test runner (202 tests)" },
      { name: "Prisma (CLI)", version: "6.19.3", license: "Apache-2.0", url: "https://www.prisma.io", note: "Database schema tooling at build time" },
      { name: "Bun", version: "1.3.x", license: "MIT", url: "https://bun.com", note: "Package manager / dev runtime (dev machines only; includes the bun-types typings)" },
      { name: "React type definitions (@types/react, @types/react-dom)", version: "19.3.x", license: "MIT", url: "https://github.com/DefinitelyTyped/DefinitelyTyped", note: "TypeScript types for React — compile-time only" },
      { name: "appimagetool", version: "continuous", license: "MIT", url: "https://github.com/AppImage/appimagetool", note: "Builds the AppImage archive" },
      { name: "Headless Chromium (agent-browser)", version: "QA tooling", license: "BSD-3-Clause + Chromium", url: "https://www.chromium.org", note: "Automated end-to-end verification of every release — never shipped" },
    ],
  },
];

/** OS-level components the app relies on at runtime (user's machine). */
export const SYSTEM_COMPONENTS = [
  { name: "Your Linux kernel", detail: "mounts the AppImage's SquashFS filesystem when you launch it" },
  { name: "glibc (GNU C library)", detail: "standard C runtime used by Node.js and the native engines" },
  { name: "XDG desktop tools (xdg-open)", detail: "the launcher asks your desktop to open your default web browser" },
  { name: "Your web browser", detail: "any modern browser renders the UI — Numera works with the engine you choose" },
  { name: "Your operating system's fonts", detail: "the UI uses the system font stack; no fonts are bundled or fetched" },
] as const;
