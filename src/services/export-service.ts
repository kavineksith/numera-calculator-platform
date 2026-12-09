// src/services/export-service.ts
// BLD-01 fix: this module used to import `exportHistory` from history-service
// and `exportAllThemes` from theme-service — neither export existed, so the
// production build failed outright (4 Turbopack errors) and GET /api/export
// 500'd, poisoning the dev server. Both exports now exist and are used here.
import "server-only";
import { exportHistory } from "./history-service";
import { themeService } from "./theme-service";

export async function exportAllData() {
  const [history, themes] = await Promise.all([exportHistory(), themeService.exportAll()]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    history,
    themes,
  };
}
