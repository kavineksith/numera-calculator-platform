// src/app/api/evaluate/route.ts
// Stateless evaluation endpoint — does NOT persist to history. Used by the
// calculator for live preview / explicit evaluation without saving.
//
// API-01 fix: error responses now include the human-readable message. The
// old response embedded the Error instance, whose `message` is
// non-enumerable — JSON serialization dropped it and clients only ever saw
// {code, name} with no explanation.
import { NextRequest } from "next/server";
import { jsonBody } from "@/lib/security/headers";
import { evaluateRequestSchema } from "@/lib/validation/expression";
import { tryEvaluate } from "@/engine";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = evaluateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonBody(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const outcome = tryEvaluate(parsed.data.expression, {
    angleUnit: parsed.data.angleUnit,
  });
  return jsonBody({
    ok: outcome.ok,
    ...(outcome.ok
      ? { result: outcome.text }
      : {
          error: {
            code: outcome.error?.code ?? "EVALUATION_ERROR",
            name: outcome.error?.name ?? "EvaluationError",
            message: outcome.error?.message ?? "Evaluation failed",
          },
        }),
  });
}
