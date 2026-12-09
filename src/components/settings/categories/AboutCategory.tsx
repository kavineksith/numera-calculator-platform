// src/components/settings/categories/AboutCategory.tsx
// v1.1.1: legal & transparency surfaces — MIT license text, the full
// third-party inventory (from src/lib/notices.ts), the no-warranty
// disclaimer, and links to every shipped legal document.

"use client";

import Image from "next/image";
import { SectionTitle, InfoList, Separator } from "./shared";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { APP_NAME, APP_VERSION } from "@/lib/version";
import {
  NOTICES_DISCLAIMER,
  NOT_USED_LIST,
  NUMERA_LICENSE,
  SYSTEM_COMPONENTS,
  THIRD_PARTY_GROUPS,
} from "@/lib/notices";

/** Same-origin documents synced into public/legal/ at build time. */
const LEGAL_DOCS: { label: string; file: string; description: string }[] = [
  { label: "Privacy Policy", file: "PRIVACY.md", description: "What data exists, where it lives, your rights" },
  { label: "Cookie & Compliance", file: "COMPLIANCE.md", description: "Storage consent, regional laws, regime matrix" },
  { label: "Third-Party Notices", file: "THIRD_PARTY_NOTICES.md", description: "Every library, license and upstream link" },
  { label: "Terms & Disclaimer", file: "TERMS.md", description: "No warranty; your responsibilities" },
  { label: "Accessibility", file: "ACCESSIBILITY.md", description: "WCAG statement and standards mapping" },
  { label: "Security", file: "SECURITY.md", description: "Threat model and implemented controls" },
  { label: "License (MIT)", file: "LICENSE", description: "Numera's license" },
  { label: "Changelog", file: "CHANGELOG.md", description: "Release history" },
];

export function AboutCategory() {
  return (
    <div className="space-y-6">
      <SectionTitle
        title="About"
        description="Numera — Professional Multi-Mode Calculator Platform."
      />

      {/* ── App identity ─────────────────────────────────────────── */}
      <div className="rounded-xl border p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Image
            src="/numera-icon-128.png"
            alt="Numera logo"
            width={48}
            height={48}
            className="rounded-md shrink-0"
          />
          <div>
            <div className="text-sm font-semibold">{APP_NAME}</div>
            <div className="text-xs opacity-70">Version {APP_VERSION} · MIT License</div>
          </div>
        </div>
        <div className="text-xs leading-6 space-y-1">
          <div><span className="opacity-70">Stack:</span> Next.js 16, TypeScript 5, Tailwind CSS 4, shadcn/ui, Prisma + SQLite</div>
          <div><span className="opacity-70">Math engine:</span> Pure-TS tokenizer + recursive-descent parser + AST evaluator (Decimal.js arithmetic)</div>
          <div><span className="opacity-70">Tests:</span> <code>bun run test</code> — vitest suite (engine + regression + API contracts + consent + notices)</div>
          <div><span className="opacity-70">Privacy:</span> local-first, zero telemetry, zero third-party requests; see Privacy &amp; Security tab</div>
        </div>
      </div>

      {/* ── License ──────────────────────────────────────────────── */}
      <div className="space-y-3">
        <SectionTitle
          title="License"
          description="Numera itself is free, open-source software."
        />
        <InfoList>
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">{NUMERA_LICENSE.name} ({NUMERA_LICENSE.spdx})</span>
            <a
              href="/legal/LICENSE"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs underline underline-offset-2 shrink-0"
            >
              Full document ↗
            </a>
          </div>
          <p className="opacity-80">{NUMERA_LICENSE.summary}</p>
          <p className="opacity-60">{NUMERA_LICENSE.copyrightLine}</p>
        </InfoList>
        <Accordion type="single" collapsible>
          <AccordionItem value="license-text">
            <AccordionTrigger className="text-sm py-2">Read the full MIT License text</AccordionTrigger>
            <AccordionContent>
              <pre className="text-[11px] leading-5 whitespace-pre-wrap font-mono rounded-lg border bg-muted/40 p-3 max-h-64 overflow-y-auto">
                {NUMERA_LICENSE.fullText}
              </pre>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* ── Third-party software ─────────────────────────────────── */}
      <div className="space-y-3">
        <SectionTitle
          title="Third-Party Software"
          description="Open-source components bundled with or used to build Numera."
        />
        <p className="text-xs leading-5 opacity-70">{NOTICES_DISCLAIMER}</p>

        <Accordion type="multiple" defaultValue={["app"]}>
          {THIRD_PARTY_GROUPS.map((group) => (
            <AccordionItem key={group.id} value={group.id}>
              <AccordionTrigger className="text-sm py-2 text-left">
                {group.label}
              </AccordionTrigger>
              <AccordionContent>
                <p className="text-xs leading-5 opacity-70 mb-2">{group.description}</p>
                <ul className="space-y-1.5">
                  {group.entries.map((e) => (
                    <li
                      key={e.name}
                      className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium leading-5">
                          {e.name}{" "}
                          <span className="opacity-60 font-normal">v{e.version}</span>
                        </div>
                        <div className="text-[11px] leading-4 opacity-70">{e.note}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 pt-0.5">
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono">
                          {e.license}
                        </span>
                        <a
                          href={e.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] underline underline-offset-2"
                          aria-label={`${e.name} website (opens in your browser)`}
                        >
                          website ↗
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}

          <AccordionItem value="system">
            <AccordionTrigger className="text-sm py-2 text-left">
              Your system components Numera relies on
            </AccordionTrigger>
            <AccordionContent>
              <ul className="text-xs leading-6 space-y-1">
                {SYSTEM_COMPONENTS.map((s) => (
                  <li key={s.name}>
                    <span className="font-medium">{s.name}</span>
                    <span className="opacity-70"> — {s.detail}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] leading-4 opacity-60 mt-2">
                These belong to your operating system and stay under their
                vendor&apos;s terms; Numera never modifies them.
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="not-used">
            <AccordionTrigger className="text-sm py-2 text-left">
              Frequently asked about — NOT used in Numera
            </AccordionTrigger>
            <AccordionContent>
              <p className="text-xs leading-5 opacity-70 mb-2">
                Numera is not an Electron app and contains none of the
                following; the right column shows what is used instead.
              </p>
              <ul className="text-xs leading-6 space-y-1">
                {NOT_USED_LIST.map((n) => (
                  <li key={n.name} className="flex justify-between gap-3">
                    <span className="font-medium">{n.name}</span>
                    <span className="opacity-70 text-right">{n.instead}</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* ── Legal documents ──────────────────────────────────────── */}
      <div className="space-y-3">
        <SectionTitle
          title="Legal & Compliance Documents"
          description="Complete documents ship inside the app and open in your browser."
        />
        <ul className="rounded-xl border divide-y">
          {LEGAL_DOCS.map((d) => (
            <li key={d.file}>
              <a
                href={`/legal/${d.file}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 px-4 py-2.5 hover:bg-accent/50 transition-colors duration-75"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-5">{d.label}</span>
                  <span className="block text-xs leading-4 opacity-70">{d.description}</span>
                </span>
                <span className="text-xs opacity-60 shrink-0">open ↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <Separator />

      <p className="text-xs leading-5 opacity-70">
        All arithmetic is exact via Decimal.js. Transcendental functions
        (sin/cos/log/exp) use IEEE-754 doubles and carry ~15–16 significant
        digits of precision. Numera is provided &ldquo;as is&rdquo;, without
        warranty of any kind — see <a href="/legal/TERMS.md" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Terms &amp; Disclaimer</a>.
      </p>
    </div>
  );
}
