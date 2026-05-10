import type { UserRole } from "../models/User.ts";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
        role: UserRole;
        instrument?: string;
      };
    }
  }
}

export {};
