// src/app/api/privacy/purge/route.ts
// "Delete all my data" — the in-app erasure right (GDPR Art. 17, CCPA
// delete, LGPD eliminação, PIPL 删除, etc.).
//
// Removes every piece of USER-created data from the local database:
//   - all calculation history
//   - all recovery snapshots
//   - all uploaded background images (rows + files on disk)
//   - all custom (non-built-in) themes
//   - the stored settings row (settings return to defaults)
// Built-in themes are kept (they ship with the app and contain no user data).
// The browser's localStorage keys are purged client-side by the caller
// (Settings → Privacy & Security), which then reloads the page.
//
// Security: like DELETE /api/history/all, this requires `{ confirm: true }`
// in the JSON body, and all requests pass through the proxy's Origin check.

import { NextRequest } from "next/server";
import { jsonBody } from "@/lib/security/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { historyService } from "@/services/history-service";
import { clearSnapshots } from "@/repositories/recovery-repo";
import { listAllImages, removeImage } from "@/services/image-service";
import { settingsService } from "@/services/settings-service";

export const dynamic = "force-dynamic";

const purgeSchema = z.object({
  confirm: z.literal(true),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = purgeSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody(
      {
        error:
          "Explicit confirmation required: send { \"confirm\": true }. This route wipes all user-created data.",
      },
      { status: 400 },
    );
  }

  const counts = {
    history: 0,
    recovery: 0,
    images: 0,
    customThemes: 0,
    settings: 0,
  };

  // 1. History
  await historyService.clearAll();

  // 2. Recovery snapshots
  const rec = await clearSnapshots();
  counts.recovery = rec.count;

  // 3. Uploaded images — rows first (so files can be unlinked), then files.
  const images = await listAllImages(1000);
  for (const img of images) {
    await removeImage(img.id);
  }
  counts.images = images.length;

  // 4. Custom themes (keep built-ins — they contain no user data)
  const themes = await db.theme.deleteMany({ where: { isBuiltIn: false } });
  counts.customThemes = themes.count;

  // 5. Stored settings row (settings revert to defaults)
  await settingsService.reset();
  counts.settings = 1;

  return jsonBody({ purged: true, counts });
}
