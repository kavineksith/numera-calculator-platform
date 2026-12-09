import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// CFG-07 fix: the previous config disabled the entire safety net
// (no-undef, no-unreachable, exhaustive-deps, ...), letting the shipped
// integration defects through. Default rule sets are now kept, with only
// pragmatic adjustments for this codebase.
const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, {
  rules: {
    // TypeScript rules — keep enabled, allow warnings-free pragmatism
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    "@typescript-eslint/no-non-null-assertion": "off",

    // React rules — exhaustive-deps stays ON (UI-02 class bugs)
    "react-hooks/exhaustive-deps": "error",
    "react/no-unescaped-entities": "off",

    // react-hooks 7.1 (pulled in by eslint-config-next 16.5) enables the
    // compiler-powered `set-state-in-effect` rule. v1.0 intentionally loads
    // data on mount via effects (history fetch with sequence guard, settings
    // fetch, theme hydration ordered against the pre-hydration script) and
    // ships no data-fetching library; the mount-effect pattern is deliberate
    // and covered by the UI verification pass. Revisit when a fetching
    // library (SWR/react-query) is adopted.
    "react-hooks/set-state-in-effect": "off",

    // Next.js rules
    "@next/next/no-img-element": "warn",
  },
}, {
  ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts", "examples/**", "skills", "tests/**"],
}];

export default eslintConfig;
