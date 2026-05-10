import jwt from "jsonwebtoken";
import type { SafeUser, UserRole } from "../models/User.ts";

const secret = process.env.JWT_SECRET;

export type JwtPayload = {
  sub: string;
  username: string;
  role: UserRole;
  instrument?: string;
};

function getSecret(): string {
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET must be set to a long random string (16+ chars)");
  }
  return secret;
}

function getExpiresInSeconds(): number {
  const raw = process.env.JWT_EXPIRES_SEC?.trim();
  if (raw) {
    const n = Number(raw);
    if (!Number.isNaN(n) && n > 0) {
      return n;
    }
  }
  return 7 * 24 * 60 * 60;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: getExpiresInSeconds() });
}

// Maps API user shape → JWT claims (no password fields).
export function signTokenForUser(user: SafeUser): string {
  const payload: JwtPayload = {
    sub: user.id,
    username: user.username,
    role: user.role,
  };
  if (user.instrument) {
    payload.instrument = user.instrument;
  }
  return signToken(payload);
}

const roles: readonly UserRole[] = ["admin", "player", "singer"];

function isUserRole(v: unknown): v is UserRole {
  return typeof v === "string" && (roles as readonly string[]).includes(v);
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, getSecret());
  if (typeof decoded !== "object" || decoded === null) {
    throw new Error("Invalid token");
  }
  const obj = decoded as Record<string, unknown>;
  const { sub, username, role, instrument } = obj;
  if (typeof sub !== "string" || typeof username !== "string" || !isUserRole(role)) {
    throw new Error("Invalid token payload");
  }
  if (instrument !== undefined && typeof instrument !== "string") {
    throw new Error("Invalid token payload");
  }
  const out: JwtPayload = { sub, username, role };
  if (typeof instrument === "string" && instrument.length > 0) {
    out.instrument = instrument;
  }
  return out;
}
