// src/app/api/history/[id]/route.ts
//
// Security:
// - DELETE /api/history/all requires a `confirm: true` field in the JSON body.
//   This prevents a CSRF attacker from trivially wiping all history (even
//   if they bypass the proxy's Origin check, they cannot guess the body
//   field name unless they can read the response of a preflight).
// - All mutations run through the proxy which validates Origin.
// - GET/DELETE return only items matching the supplied id (no IDOR possible
//   since there is no per-user data partitioning in this single-user app).
// - API-05 fix: DELETE of a missing id returns 404, not an unhandled
//   Prisma P2025 500.
// - API-09 fix: PATCH honors the requested `starred` value instead of
//   blindly toggling.

import { NextRequest } from "next/server";
import { historyService } from "@/services/history-service";
import { jsonBody } from "@/lib/security/headers";
import { z } from "zod";

export const dynamic = "force-dynamic";

const idIsUnsafe = (id: string) =>
  id.includes("..") || id.includes("/") || id.includes("\\");

const patchSchema = z.object({
  starred: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  // Reject IDs that look like path traversal attempts early.
  if (idIsUnsafe(id)) {
    return jsonBody({ error: "Invalid id" }, { status: 400 });
  }
  const item = await historyService.get(id);
  if (!item) return jsonBody({ error: "Not found" }, { status: 404 });
  return jsonBody(item);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (idIsUnsafe(id)) {
    return jsonBody({ error: "Invalid id" }, { status: 400 });
  }
  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody({ error: "Invalid patch body" }, { status: 400 });
  }
  if (parsed.data.starred !== undefined) {
    // API-09: set the REQUESTED value (no toggle-by-coincidence).
    const item = await historyService.setStarred(id, parsed.data.starred);
    return jsonBody(item ?? { error: "Not found" }, { status: item ? 200 : 404 });
  }
  return jsonBody({ error: "Nothing to update" }, { status: 400 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (idIsUnsafe(id)) {
    return jsonBody({ error: "Invalid id" }, { status: 400 });
  }

  // Destructive "clear all" operation requires explicit confirmation in the
  // body. This is a second layer of defense beyond the proxy's Origin check.
  if (id === "all") {
    const body = await req.json().catch(() => ({}));
    if (!body || body.confirm !== true) {
      return jsonBody(
        {
          error: "Confirmation required",
          message: "Send { confirm: true } in the request body to clear all history.",
        },
        { status: 400 },
      );
    }
    await historyService.clearAll();
    return jsonBody({ cleared: true });
  }
  const deleted = await historyService.delete(id);
  if (!deleted) {
    return jsonBody({ error: "Not found" }, { status: 404 });
  }
  return jsonBody(deleted);
}
