/** Mirrors `server/src/models/User.ts` — what the API returns (no `passwordHash`). */
export type UserRole = "admin" | "player" | "singer";

/** Regular signup (`POST /api/auth/signup`): player supplies `instrument`, singer does not. */
export type SignupPayload =
  | { role: "player"; username: string; password: string; instrument: string }
  | { role: "singer"; username: string; password: string };

export type SafeUser = {
  id: string;
  username: string;
  role: UserRole;
  instrument?: string;
};

/** `POST /api/auth/login`, `POST /api/auth/signup`, `POST /api/auth/signup/admin` (201). */
export type AuthTokenResponse = {
  token: string;
  user: SafeUser;
};

/** `GET /api/auth/me` */
export type MeResponse = {
  user: SafeUser;
};
