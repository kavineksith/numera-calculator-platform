// src/services/history-service.ts
// Server-only service: business logic for calculation history.
//
// The /api/history routes call historyService.list / .get / .evaluateAndStore /
// .setStarred / .clearAll / .delete. This module implements that contract on
// top of Prisma.
//
// API-09 fix: setStarred(id, value) honors the REQUESTED value (toggleStar
// flipped whatever was stored, which silently unstars when the client list
// is stale).
// API-05 fix: delete() maps Prisma P2025 (row not found) to null so the route
// can answer 404 instead of an unhandled 500.
// BLD-01 fix: exportHistory() exists — the production build used to fail
// because export-service imported it and it was never implemented.

import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { tryEvaluate, formatDecimal, type AngleUnit } from "@/engine";
import type { CalculatorMode } from "@/lib/validation/expression";

export type HistoryItem = Prisma.CalculationHistoryGetPayload<object>;

export interface HistoryListResult {
  items: HistoryItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HistoryListQuery {
  mode?: string;
  search?: string;
  starred?: boolean;
  sort?: "createdAt_asc" | "createdAt_desc";
  page: number;
  pageSize: number;
}

export interface HistoryService {
  list(query: HistoryListQuery): Promise<HistoryListResult>;
  get(id: string): Promise<HistoryItem | null>;
  /** Evaluate the expression with the math engine and store the result. */
  evaluateAndStore(
    expression: string,
    mode: CalculatorMode,
    angleUnit: string,
  ): Promise<HistoryItem>;
  /** Insert an entry trusting the caller-provided result (bulk import). */
  importEntry(input: {
    expression: string;
    result: string;
    mode: CalculatorMode;
    angleUnit?: string | null;
    error?: string | null;
  }): Promise<HistoryItem>;
  setStarred(id: string, starred: boolean): Promise<HistoryItem | null>;
  /** Returns null when the id does not exist (route answers 404). */
  delete(id: string): Promise<{ deleted: string } | null>;
  clearAll(): Promise<{ cleared: true }>;
}

export const historyService: HistoryService = {
  async list(query) {
    const where: Prisma.CalculationHistoryWhereInput = {};
    if (query.mode) where.mode = query.mode;
    if (query.starred !== undefined) where.starred = query.starred;
    if (query.search) {
      // NOTE (API-19/DB-06): verified empirically — Prisma's SQLite `contains`
      // maps to LIKE, which IS case-insensitive for ASCII, so searching
      // "sin" matches "SIN(30)". No extra normalization needed.
      where.OR = [
        { expression: { contains: query.search } },
        { result: { contains: query.search } },
      ];
    }
    const orderBy: Prisma.CalculationHistoryOrderByWithRelationInput =
      query.sort === "createdAt_asc"
        ? { createdAt: "asc" }
        : { createdAt: "desc" };
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const [items, total] = await Promise.all([
      db.calculationHistory.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.calculationHistory.count({ where }),
    ]);
    return { items, total, page, pageSize };
  },

  async get(id) {
    return db.calculationHistory.findUnique({ where: { id } });
  },

  async evaluateAndStore(expression, mode, angleUnit) {
    const unit: AngleUnit = angleUnit === "deg" ? "deg" : "rad";
    const outcome = tryEvaluate(expression, { angleUnit: unit });
    const result = outcome.ok ? outcome.text ?? "" : "Error";
    const error = outcome.ok ? null : (outcome.error?.message ?? "Error");
    return db.calculationHistory.create({
      data: {
        expression,
        result,
        mode,
        angleUnit: angleUnit ?? null,
        error,
      },
    });
  },

  async importEntry(input) {
    return db.calculationHistory.create({
      data: {
        expression: input.expression,
        result: input.result,
        mode: input.mode,
        angleUnit: input.angleUnit ?? null,
        error: input.error ?? null,
      },
    });
  },

  async setStarred(id, starred) {
    try {
      return await db.calculationHistory.update({
        where: { id },
        data: { starred },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return null;
      }
      throw e;
    }
  },

  async delete(id) {
    try {
      await db.calculationHistory.delete({ where: { id } });
      return { deleted: id };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return null; // API-05: caller answers 404
      }
      throw e;
    }
  },

  async clearAll() {
    await db.calculationHistory.deleteMany({});
    return { cleared: true as const };
  },
};

/** BLD-01 fix: full-history dump for the export feature (no pagination). */
export async function exportHistory(): Promise<HistoryItem[]> {
  return db.calculationHistory.findMany({
    orderBy: { createdAt: "asc" },
  });
}

// Re-export for any callers that imported the legacy function names.
export { formatDecimal };

// Legacy compatibility wrappers.
export async function fetchHistoryPage(query: {
  page?: number;
  pageSize?: number;
  search?: string;
  mode?: string;
  sort?: "asc" | "desc";
  starred?: boolean;
}): Promise<HistoryListResult> {
  const sort =
    query.sort === "asc"
      ? ("createdAt_asc" as const)
      : ("createdAt_desc" as const);
  return historyService.list({
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
    search: query.search,
    mode: query.mode,
    starred: query.starred,
    sort,
  });
}

export async function saveCalculation(input: {
  expression: string;
  result: string;
  mode: CalculatorMode;
  angleUnit?: string | null;
  error?: string | null;
}) {
  return historyService.importEntry(input);
}
