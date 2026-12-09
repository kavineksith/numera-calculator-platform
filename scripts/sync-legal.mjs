// scripts/sync-legal.mjs
// Copies the canonical root-level legal & compliance documents into
// public/legal/ so the shipped app can serve them at /legal/<name>
// (rendered by Settings → About → Legal & Compliance Documents).
//
// Run automatically as the first step of `npm run build` / `bun run build`.
// Canonical files always stay at the repository root; this copy is refreshed
// on every build, so it can never drift.
import { copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = root;
const destDir = join(root, "public", "legal");

const DOCS = [
  "LICENSE",
  "PRIVACY.md",
  "COMPLIANCE.md",
  "THIRD_PARTY_NOTICES.md",
  "TERMS.md",
  "ACCESSIBILITY.md",
  "SECURITY.md",
  "CHANGELOG.md",
];

mkdirSync(destDir, { recursive: true });

let copied = 0;
for (const name of DOCS) {
  const src = join(srcDir, name);
  try {
    if (!statSync(src).isFile()) throw new Error("not a regular file");
  } catch {
    console.warn(`[sync-legal] WARNING: ${name} not found at repo root — skipped`);
    continue;
  }
  copyFileSync(src, join(destDir, name));
  copied += 1;
}

// Sanity: never ship an empty legal folder silently.
if (copied < DOCS.length) {
  console.warn(`[sync-legal] ${copied}/${DOCS.length} documents synced`);
} else {
  console.log(`[sync-legal] ${copied}/${DOCS.length} legal documents synced to public/legal/`);
}

// Report what is in the folder now (for build logs).
console.log(`[sync-legal] serving: ${readdirSync(destDir).sort().join(", ")}`);
