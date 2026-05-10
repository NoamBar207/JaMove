import { Router } from "express";
import type { Request } from "express";
import { asyncHandler } from "../../lib/asyncHandler.ts";
import { requireAuth } from "../../middleware/auth.ts";
import {
  DEFAULT_ROOM_ID,
  ensureRoom,
  resolveRoomIdParam,
  snapshot,
} from "../../socket/rehearsal/stateStore.ts";

const router = Router();

function roomIdFromRequestQuery(req: Request): string {
  const raw = req.query.roomId;
  if (typeof raw === "string") return resolveRoomIdParam(raw);
  if (Array.isArray(raw) && typeof raw[0] === "string") {
    return resolveRoomIdParam(raw[0]);
  }
  return DEFAULT_ROOM_ID;
}

router.get(
  "/state",
  requireAuth,
  asyncHandler(async (req, res) => {
    const roomId = roomIdFromRequestQuery(req);
    res.json({ state: snapshot(ensureRoom(roomId)) });
  })
);

export default router;
