// src/app/api/themes/export/route.ts
import { themeService } from "@/services/theme-service";
import { applySecurityHeaders } from "@/lib/security/headers";

export const dynamic = "force-dynamic";

export async function GET() {
  const themes = await themeService.exportAll();
  const r = new Response(JSON.stringify({ version: 1, themes }, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": 'attachment; filename="calculator-themes.json"',
    },
  });
  applySecurityHeaders(r.headers);
  return r;
}
