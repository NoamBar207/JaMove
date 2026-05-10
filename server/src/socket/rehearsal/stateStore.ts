import type { Server } from "socket.io";
import type { RehearsalStatePayload } from "./types.ts";

export const DEFAULT_ROOM_ID = "rehearsal-room";

/** Same rules as handshake `auth.roomId` — used by HTTP GET /state query param. */
export function resolveRoomIdParam(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_ROOM_ID;
  const id = value.trim();
  if (id.length === 0 || id.length > 128) return DEFAULT_ROOM_ID;
  return id;
}

const rooms = new Map<string, RehearsalStatePayload>();

function createDefault(): RehearsalStatePayload {
  return {
    view: "main",
    query: "",
    songId: null,
    autoScroll: false,
    autoScrollStartedAt: null,
  };
}

export function ensureRoom(roomId: string): RehearsalStatePayload {
  let s = rooms.get(roomId);
  if (!s) {
    s = createDefault();
    rooms.set(roomId, s);
  }
  return s;
}

export function snapshot(s: RehearsalStatePayload): RehearsalStatePayload {
  const now = Date.now();
  return {
    view: s.view,
    query: s.query,
    songId: s.songId,
    autoScroll: s.autoScroll,
    autoScrollStartedAt: s.autoScrollStartedAt ?? null,
    serverTimeMs: now,
    ...(s.scrollPosition !== undefined ? { scrollPosition: s.scrollPosition } : {}),
  };
}

export function applyAndBroadcast(
  io: Server,
  roomId: string,
  mutator: (s: RehearsalStatePayload) => void
): void {
  const s = ensureRoom(roomId);
  mutator(s);
  io.to(roomId).emit("state:update", snapshot(s));
}
