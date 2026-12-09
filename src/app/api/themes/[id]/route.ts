// src/app/api/themes/[id]/route.ts
import { NextRequest } from "next/server";
import { themeService, ThemeServiceError } from "@/services/theme-service";
import { jsonBody } from "@/lib/security/headers";
import { themeConfigSchema } from "@/lib/validation/theme";

export const dynamic = "force-dynamic";

const idIsUnsafe = (id: string) =>
  id.includes("..") || id.includes("/") || id.includes("\\");

function themeErrorResponse(err: unknown): ReturnType<typeof jsonBody> {
  if (err instanceof ThemeServiceError) {
    const status =
      err.code === "not_found" ? 404 : err.code === "conflict" ? 409 : 400;
    return jsonBody({ error: err.message }, { status });
  }
  return jsonBody({ error: "Theme operation failed" }, { status: 400 });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (idIsUnsafe(id)) {
    return jsonBody({ error: "Invalid id" }, { status: 400 });
  }
  const theme = await themeService.get(id);
  if (!theme) return jsonBody({ error: "Not found" }, { status: 404 });
  return jsonBody(theme);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (idIsUnsafe(id)) {
    return jsonBody({ error: "Invalid id" }, { status: 400 });
  }
  const body = await req.json().catch(() => null);
  const parsed = themeConfigSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody({ error: "Invalid theme", issues: parsed.error.issues }, { status: 400 });
  }
  try {
    const updated = await themeService.update(id, parsed.data);
    return jsonBody(updated);
  } catch (err) {
    return themeErrorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (idIsUnsafe(id)) {
    return jsonBody({ error: "Invalid id" }, { status: 400 });
  }
  try {
    await themeService.delete(id);
    return jsonBody({ deleted: id });
  } catch (err) {
    return themeErrorResponse(err);
  }
}
