import { Router } from "express";
import { query, param } from "express-validator";
import { asyncHandler } from "../../lib/asyncHandler.ts";
import { getSongByIdCatalog, searchSongsCatalog } from "./songs.catalogMerge.ts";
import { validateRequest } from "../../lib/validateRequest.ts";

const router = Router();

router.get(
  "/search",
  query("q")
    .optional()
    .isString()
    .isLength({ max: 200 })
    .withMessage("q must be a string up to 200 characters"),
  validateRequest,
  asyncHandler(async (req, res) => {
    const raw = req.query.q;
    const q = typeof raw === "string" ? raw : "";
    const songs = await searchSongsCatalog(q);
    res.json({ songs });
  })
);

router.get(
  "/:id",
  param("id").trim().notEmpty().isLength({ max: 128 }).withMessage("Invalid song id"),
  validateRequest,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const song = await getSongByIdCatalog(id);
    if (!song) {
      res.status(404).json({ error: "Song not found" });
      return;
    }
    res.json({ song });
  })
);

export default router;
