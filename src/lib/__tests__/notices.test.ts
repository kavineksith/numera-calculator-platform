// src/lib/__tests__/notices.test.ts
// Guards for the third-party notices system (v1.1.1):
//   1. every dependency declared in package.json is disclosed in the inventory
//   2. every entry is complete and points to an https upstream URL
//   3. APP_VERSION cannot drift from package.json
//   4. the libraries users most often ask about are explicitly covered
//      (either disclosed, or listed as NOT used)
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  THIRD_PARTY_GROUPS,
  NOT_USED_LIST,
  NUMERA_LICENSE,
  NOTICES_DISCLAIMER,
} from "../notices";
import { APP_VERSION } from "../version";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));

/** Normalize a package/entry name for fuzzy disclosure matching. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** All names disclosed anywhere in the inventory (normalized). */
const disclosedNames = THIRD_PARTY_GROUPS.flatMap((g) =>
  g.entries.map((e) => norm(e.name)),
);

/** A declared dependency counts as disclosed if its name (normalized) is
 *  contained in an inventory row's name, or vice versa — rows may aggregate
 *  (e.g. "Radix UI (10 packages)" covers every @radix-ui/* package). */
const isDisclosed = (dep: string) => {
  const d = norm(dep);
  return disclosedNames.some((n) => n.includes(d) || d.includes(n));
};

describe("third-party notices inventory", () => {
  it("discloses every runtime dependency declared in package.json", () => {
    const missing = Object.keys(pkg.dependencies).filter((dep) => !isDisclosed(dep));
    expect(missing, `dependencies missing from notices: ${missing.join(", ")}`).toEqual([]);
  });

  it("discloses every dev dependency declared in package.json", () => {
    const missing = Object.keys(pkg.devDependencies).filter((dep) => !isDisclosed(dep));
    expect(missing, `devDependencies missing from notices: ${missing.join(", ")}`).toEqual([]);
  });

  it("every entry has a name, version, license and an https upstream URL", () => {
    for (const group of THIRD_PARTY_GROUPS) {
      expect(group.id).toBeTruthy();
      expect(group.label).toBeTruthy();
      expect(group.description).toBeTruthy();
      expect(typeof group.shipped).toBe("boolean");
      for (const e of group.entries) {
        expect(e.name, `${group.id}: name`).toBeTruthy();
        expect(e.version, `${e.name}: version`).toBeTruthy();
        expect(e.license, `${e.name}: license`).toBeTruthy();
        expect(e.note, `${e.name}: note`).toBeTruthy();
        expect(e.url, `${e.name}: url`).toMatch(/^https:\/\//);
      }
    }
  });

  it("the user-facing disclaimer states the no-warranty position", () => {
    expect(NOTICES_DISCLAIMER).toMatch(/do not own, endorse, guarantee or warrant/i);
    expect(NOTICES_DISCLAIMER).toMatch(/contact the upstream projects/i);
  });

  it("explicitly covers the libraries people most often ask about", () => {
    const notUsed = NOT_USED_LIST.map((n) => norm(n.name));
    for (const asked of [
      "electron",
      "jquery",
      "bootstrap",
      "vite",
      "sass",
      "anime.js",
      "animate.css",
    ]) {
      expect(
        notUsed.some((n) => n.includes(norm(asked)) || norm(asked).includes(n)),
        `"${asked}" must appear in NOT_USED_LIST (asked-about library)`,
      ).toBe(true);
    }
  });

  it("ships Numera's MIT license text with the copyright line", () => {
    expect(NUMERA_LICENSE.spdx).toBe("MIT");
    expect(NUMERA_LICENSE.fullText).toContain("MIT License");
    expect(NUMERA_LICENSE.fullText).toContain("Copyright (c) 2026 Kavin Eksith");
    expect(NUMERA_LICENSE.fullText).toContain("WITHOUT WARRANTY OF ANY KIND");
  });
});

describe("app version pin", () => {
  it("APP_VERSION matches package.json", () => {
    expect(APP_VERSION).toBe(pkg.version);
  });
});
