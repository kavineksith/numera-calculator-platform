// src/app/api/health/route.ts
// API-15 fix: version is read from package.json (single source of truth)
// instead of a hardcoded "0.1.0" that drifts from the real release version.
import { jsonBody } from "@/lib/security/headers";
import pkg from "../../../../package.json";

export const dynamic = "force-dynamic";

export async function GET() {
  return jsonBody({
    status: "ok",
    service: "calculator-platform",
    time: new Date().toISOString(),
    version: pkg.version,
  });
}
