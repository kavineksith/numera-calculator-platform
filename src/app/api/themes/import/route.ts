// src/app/api/themes/import/route.ts
import { NextRequest } from "next/server";
import { themeService, ThemeServiceError } from "@/services/theme-service";
import { jsonBody } from "@/lib/security/headers";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const overwrite = typeof body?.overwrite === "boolean" ? body.overwrite : false;
  const payload = body?.theme ?? body;
  try {
    const imported = await themeService.importTheme(payload, overwrite);
    return jsonBody({ imported: true, theme: imported }, { status: 201 });
  } catch (err) {
    if (err instanceof ThemeServiceError) {
      const status =
        err.code === "not_found" ? 404 : err.code === "conflict" ? 409 : 400;
      return jsonBody({ imported: false, error: err.message }, { status });
    }
    return jsonBody({ imported: false, error: "Invalid theme" }, { status: 400 });
  }
}
