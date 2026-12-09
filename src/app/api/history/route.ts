// src/app/api/history/route.ts
// History list / create / bulk-import endpoints.
//
// Security:
// - GET uses query-string validation via `historyQuerySchema`.
// - POST uses `evaluateRequestSchema` (expression charset + validated mode
//   and angle unit — API-02) BEFORE anything reaches the engine or the DB.
// - PUT (bulk import) validates every entry against a strict array schema
//   and trusts the caller-provided results (API-08).
// - All mutations require a same-origin request (enforced by the proxy).
// - Rate limiting is applied once, at the proxy (API-10).

import { NextRequest } from "next/server";
import { historyService, type HistoryItem } from "@/services/history-service";
import { jsonBody } from "@/lib/security/headers";
import {
  evaluateRequestSchema,
  createHistoryEntrySchema,
  historyQuerySchema,
} from "@/lib/validation/expression";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;

  // Validate query params with Zod — rejects garbage like page=abc or
  // unknown sort values.
  const parsed = historyQuerySchema.safeParse({
    page: url.searchParams.get("page") ?? "1",
    pageSize: url.searchParams.get("pageSize") ?? "20",
    search: url.searchParams.get("q") ?? url.searchParams.get("search") ?? undefined,
    mode: url.searchParams.get("mode") ?? undefined,
    sort: url.searchParams.get("sort") ?? "desc",
    starred: url.searchParams.get("starred") ?? undefined,
  });
  if (!parsed.success) {
    return jsonBody({ error: "Invalid query", issues: parsed.error.issues }, { status: 400 });
  }
  // historyQuerySchema uses sort=asc|desc; map to the service's
  // createdAt_asc|desc form.
  const sort =
    parsed.data.sort === "asc"
      ? ("createdAt_asc" as const)
      : ("createdAt_desc" as const);

  const result = await historyService.list({
    mode: parsed.data.mode,
    search: parsed.data.search,
    starred: parsed.data.starred,
    sort,
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
  });
  return jsonBody(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return jsonBody({ error: "Invalid request body" }, { status: 400 });
  }

  // Validate the expression (charset guard) AND the mode/angleUnit enums.
  const parsed = evaluateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody(
      { error: "Invalid expression", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  // API-02 fix: use ONLY schema-validated values (mode used to be read raw
  // from the body, persisting arbitrary strings).
  const result = await historyService.evaluateAndStore(
    parsed.data.expression,
    parsed.data.mode,
    parsed.data.angleUnit,
  );
  return jsonBody(result, { status: 201 });
}

// Bulk import endpoint — accepts an array of complete history entries.
// API-08 fix: the contract (and the route's own comment) says bulk import
// trusts the caller-provided result — the old implementation re-evaluated
// every expression, discarding the client's result/error and stamping
// createdAt=now(). Entries are now inserted verbatim.
const bulkImportSchema = z
  .array(createHistoryEntrySchema)
  .max(100, "Cannot import more than 100 entries at once");

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = bulkImportSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const inserted: HistoryItem[] = [];
  for (const entry of parsed.data) {
    inserted.push(
      await historyService.importEntry({
        expression: entry.expression,
        result: entry.result,
        mode: entry.mode,
        angleUnit: entry.angleUnit ?? null,
        error: entry.error ?? null,
      }),
    );
  }
  return jsonBody({ imported: inserted.length, items: inserted }, { status: 201 });
}
