// src/app/api/themes/route.ts
//
// Security:
// - GET seeds built-in themes if the table is empty (idempotent, create-only).
// - POST validates the request body against `themeConfigSchema`, which
//   constrains color values to hex/rgba and bounds all numeric fields.
// - The theme `name` is additionally checked against a "no HTML" pattern.
// - Service errors are mapped to typed status codes (404/400/409).
// - Rate limiting happens once, at the proxy (API-10).

import { NextRequest } from "next/server";
import { themeService, ThemeServiceError } from "@/services/theme-service";
import { jsonBody } from "@/lib/security/headers";
import { themeConfigSchema } from "@/lib/validation/theme";

export const dynamic = "force-dynamic";

// Theme names must be plain text — no HTML tags (defense in depth, even
// though React escapes on render).
const SAFE_NAME_PATTERN = /^[^<>{}\\]*$/;

export async function GET() {
  await themeService.ensureSeeded();
  const themes = await themeService.list();
  return jsonBody({ themes });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = themeConfigSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody(
      { error: "Invalid theme", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  // Defense in depth: reject names containing HTML special characters.
  if (!SAFE_NAME_PATTERN.test(parsed.data.name)) {
    return jsonBody(
      { error: "Theme name cannot contain HTML tags or curly braces" },
      { status: 400 },
    );
  }
  try {
    const created = await themeService.create(parsed.data);
    return jsonBody(created, { status: 201 });
  } catch (err) {
    if (err instanceof ThemeServiceError) {
      return jsonBody({ error: err.message }, { status: err.code === "conflict" ? 409 : 400 });
    }
    return jsonBody({ error: "Failed to create theme" }, { status: 400 });
  }
}
