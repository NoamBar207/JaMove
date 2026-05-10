import { Router } from "express";
import { asyncHandler } from "../../lib/asyncHandler.ts";
import { requireAuth, requireRole } from "../../middleware/auth.ts";
import {
  TAB4U_ADMIN_IMPORT_BATCH_MAX,
  importTab4uUrlsSequential,
  normalizeTab4uUrlInput,
  type Tab4uImportRow,
} from "../../workers/tab4u/tab4uImporter.ts";

const router = Router();

router.post(
  "/tab4u",
  requireAuth,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    const urls = normalizeTab4uUrlInput(req.body);
    if (urls === null || urls.length === 0) {
      res.status(400).json({
        error: "Send JSON with `url` (string) or `urls` (string array) of Tab4u song pages.",
      });
      return;
    }
    if (urls.length > TAB4U_ADMIN_IMPORT_BATCH_MAX) {
      res.status(400).json({
        error: `At most ${TAB4U_ADMIN_IMPORT_BATCH_MAX} URLs per request.`,
      });
      return;
    }

    const delayMs = Number(process.env.TAB4U_IMPORT_DELAY_MS ?? 1400);

    /** Non-spoiler response (admin tool). */
    const results: Tab4uImportRow[] = await importTab4uUrlsSequential(urls, delayMs);

    res.json({
      imported: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    });
  }),
);

export default router;
