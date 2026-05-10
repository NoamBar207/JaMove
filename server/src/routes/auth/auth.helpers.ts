import type { Response } from "express";
import { body } from "express-validator";
import bcrypt from "bcrypt";
import { User, toSafeUser, type UserRole } from "../../models/User.ts";
import { signTokenForUser } from "../../lib/jwt.ts";
import { validateRequest } from "../../lib/validateRequest.ts";

export const validate = validateRequest;

export const usernameRule = body("username")
  .trim()
  .isLength({ min: 3, max: 64 })
  .matches(/^[a-zA-Z0-9_-]+$/)
  .withMessage(
    "Username must be 3-64 characters (letters, numbers, underscore, hyphen)"
  );

export const passwordRule = body("password")
  .isLength({ min: 8, max: 128 })
  .withMessage("Password must be 8-128 characters");

function isDuplicateUsername(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: unknown }).code === 11000
  );
}

export async function registerUser(
  res: Response,
  input: {
    username: string;
    password: string;
    role: UserRole;
    instrument?: string;
  }
): Promise<void> {
  const { username, password, role, instrument } = input;
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      passwordHash,
      role,
      ...(instrument ? { instrument } : {}),
    });
    const safe = toSafeUser(user);
    res.status(201).json({ token: signTokenForUser(safe), user: safe });
  } catch (err) {
    if (isDuplicateUsername(err)) {
      res.status(409).json({ error: "Username already taken" });
      return;
    }
    throw err;
  }
}
