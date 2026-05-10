import type { Server, Socket } from "socket.io";
import { verifyToken } from "../../lib/jwt.ts";
import { resolveRoomIdParam } from "./stateStore.ts";

const BEARER = "Bearer ";

function authPayload(socket: Socket): Record<string, unknown> | undefined {
  const a = socket.handshake.auth;
  if (!a || typeof a !== "object" || Array.isArray(a)) return undefined;
  return a as Record<string, unknown>;
}

function tokenFromHandshake(socket: Socket): string | null {
  const auth = authPayload(socket);
  if (auth && typeof auth.token === "string") {
    const t = auth.token.trim();
    if (t) return t;
  }
  const header = socket.handshake.headers.authorization;
  if (typeof header === "string" && header.startsWith(BEARER)) {
    const t = header.slice(BEARER.length).trim();
    if (t) return t;
  }
  return null;
}

function roomIdFromHandshake(socket: Socket): string {
  const auth = authPayload(socket);
  return resolveRoomIdParam(auth?.roomId);
}

export function strField(body: unknown, key: string): string | undefined {
  if (body === null || typeof body !== "object") return undefined;
  const v = (body as Record<string, unknown>)[key];
  return typeof v === "string" ? v : undefined;
}

export function boolField(body: unknown, key: string): boolean | undefined {
  if (body === null || typeof body !== "object") return undefined;
  const v = (body as Record<string, unknown>)[key];
  return typeof v === "boolean" ? v : undefined;
}

export function installJwtGate(io: Server): void {
  io.use((socket, next) => {
    const token = tokenFromHandshake(socket);
    if (!token) {
      next(new Error("Unauthorized"));
      return;
    }
    try {
      const p = verifyToken(token);
      socket.data.user = {
        id: p.sub,
        username: p.username,
        role: p.role,
        ...(p.instrument ? { instrument: p.instrument } : {}),
      };
      socket.data.roomId = roomIdFromHandshake(socket);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
}
