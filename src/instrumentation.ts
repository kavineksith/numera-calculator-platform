// src/instrumentation.ts
// Runs once when the Next.js server boots (nodejs runtime).
// DB-07 fix: built-in theme seeding happens here (from the single source of
// truth in theme-service) instead of prisma/seed.js carrying a fourth,
// drifted copy of the theme definitions.

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { themeService } = await import("./services/theme-service");
      await themeService.ensureSeeded();
    } catch (e) {
      // Seeding is also lazily guarded on GET /api/themes; a boot-time
      // failure (e.g. DB not migrated yet) must not crash the server.
      console.warn("[instrumentation] Built-in theme seeding skipped:", e);
    }
  }
}
