import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { createServer } from "http";
import { Server } from "socket.io";
import authRoutes from "./routes/auth/auth.ts";
import adminImportRoutes from "./routes/admin/tab4uImport.routes.ts";
import songsRoutes from "./routes/songs/songs.ts";
import rehearsalRoutes from "./routes/rehearsal/rehearsal.ts";
import { registerRehearsalSockets } from "./socket/rehearsal/registerRehearsal.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const httpServer = createServer(app);

const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "jamoveo-server" });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin/import", adminImportRoutes);
app.use("/api/songs", songsRoutes);
app.use("/api/rehearsal", rehearsalRoutes);

/** Monorepo: server/src → repo root → client/dist (Railway / single-origin deploy). */
const clientDist = path.resolve(__dirname, "..", "..", "client", "dist");
const clientIndex = path.join(clientDist, "index.html");
if (fs.existsSync(clientIndex)) {
  app.use(express.static(clientDist, { index: false }));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    if (req.path.startsWith("/socket.io")) return next();
    res.sendFile(clientIndex, (err) => (err ? next(err) : undefined));
  });
}

const io = new Server(httpServer, {
  cors: {
    origin: clientOrigin,
    credentials: true,
  },
});

registerRehearsalSockets(io);

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
);

const PORT = Number(process.env.PORT) || 3000;

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error("MONGODB_URI is required (set it in server/.env)");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
} catch (e) {
  console.error("Failed to connect to MongoDB:", e);
  process.exit(1);
}

httpServer.listen(PORT, () => {
  console.log(`API + Socket.io: http://localhost:${PORT}`);
});
