import { Router } from "express";
import { body } from "express-validator";
import bcrypt from "bcrypt";
import { User, toSafeUser, type UserRole } from "../../models/User.ts";
import { signTokenForUser } from "../../lib/jwt.ts";
import { requireAuth } from "../../middleware/auth.ts";
import { asyncHandler } from "../../lib/asyncHandler.ts";
import {
  passwordRule,
  registerUser,
  usernameRule,
  validate,
} from "./auth.helpers.ts";

const router = Router();

router.post(
  "/signup",
  usernameRule,
  passwordRule,
  body("role")
    .optional()
    .isIn(["player", "singer"])
    .withMessage("role must be player or singer"),
  body("instrument").optional().trim().isLength({ max: 64 }),
  validate,
  asyncHandler(async (req, res) => {
    const username = String(req.body.username).trim().toLowerCase();
    const password = String(req.body.password);
    const role: UserRole = req.body.role === "singer" ? "singer" : "player";
    const rawInst =
      typeof req.body.instrument === "string" ? req.body.instrument.trim() : "";

    if (role === "player" && !rawInst) {
      res.status(400).json({ error: "instrument is required when role is player" });
      return;
    }

    await registerUser(res, {
      username,
      password,
      role,
      instrument: role === "player" ? rawInst : undefined,
    });
  })
);

router.post(
  "/signup/admin",
  usernameRule,
  passwordRule,
  body("instrument").optional().trim().isLength({ max: 64 }),
  validate,
  asyncHandler(async (req, res) => {
    const expected = process.env.ADMIN_REGISTER_SECRET;
    if (!expected || expected.length < 8) {
      res.status(503).json({ error: "Admin signup is not configured on the server" });
      return;
    }

    const fromHeader = req.headers["x-admin-register-secret"];
    const providedSecret =
      (typeof fromHeader === "string" && fromHeader) ||
      (typeof req.body.adminRegisterSecret === "string" &&
        req.body.adminRegisterSecret) ||
      "";

    if (providedSecret !== expected) {
      res.status(403).json({ error: "Invalid admin registration secret" });
      return;
    }

    const username = String(req.body.username).trim().toLowerCase();
    const password = String(req.body.password);
    const raw = req.body.instrument;
    const instrument =
      typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : undefined;

    await registerUser(res, { username, password, role: "admin", instrument });
  })
);

router.post(
  "/login",
  body("username").trim().notEmpty().isLength({ max: 64 }),
  body("password").notEmpty().isLength({ max: 128 }),
  validate,
  asyncHandler(async (req, res) => {
    const username = String(req.body.username).trim().toLowerCase();
    const password = String(req.body.password);

    const user = await User.findOne({ username });
    if (!user) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    const safe = toSafeUser(user);
    res.json({ token: signTokenForUser(safe), user: safe });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) {
      res.status(401).json({ error: "User no longer exists" });
      return;
    }
    res.json({ user: toSafeUser(user) });
  })
);

export default router;
