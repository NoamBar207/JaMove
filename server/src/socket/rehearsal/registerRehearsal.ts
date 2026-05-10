import type { Server } from "socket.io";
import { getSongByIdCatalog } from "../../routes/songs/songs.catalogMerge.ts";
import {
  boolField,
  installJwtGate,
  strField,
} from "./registerRehearsal.helpers.ts";
import { applyAndBroadcast, ensureRoom, snapshot } from "./stateStore.ts";

export function registerRehearsalSockets(io: Server): void {
  installJwtGate(io);

  io.on("connection", async (socket) => {
    const { username, role } = socket.data.user;
    const roomId = socket.data.roomId;

    console.log(`User connected: ${username} (${role})`);

    await socket.join(roomId);

    // Catch-up: one full state for this client (same payload as broadcasts).
    socket.emit("state:update", snapshot(ensureRoom(roomId)));

    // Admin listeners only — players never register these (bogus emits are ignored).
    if (role === "admin") {
      socket.on("admin:search", (msg: unknown) => {
        const q = strField(msg, "query");
        if (q === undefined) {
          socket.emit("rehearsal:error", { error: "query must be a string" });
          return;
        }
        applyAndBroadcast(io, roomId, (s) => {
          s.view = "results";
          s.query = q.slice(0, 500);
          s.songId = null;
        });
      });

      socket.on("admin:selectSong", async (msg: unknown) => {
        const rawId = strField(msg, "songId");
        if (rawId === undefined) {
          socket.emit("rehearsal:error", { error: "songId must be a string" });
          return;
        }
        const songId = rawId.trim();
        if (!songId) {
          socket.emit("rehearsal:error", { error: "songId is required" });
          return;
        }
        const record = await getSongByIdCatalog(songId);
        if (!record) {
          socket.emit("rehearsal:error", { error: "Unknown song" });
          return;
        }
        applyAndBroadcast(io, roomId, (s) => {
          s.view = "live";
          s.songId = record.id;
          if (s.autoScroll) {
            s.autoScrollStartedAt = Date.now();
          }
        });
      });

      socket.on("admin:quit", () => {
        applyAndBroadcast(io, roomId, (s) => {
          s.view = "main";
          s.query = "";
          s.songId = null;
          s.autoScroll = false;
          s.autoScrollStartedAt = null;
          delete s.scrollPosition;
        });
      });

      socket.on("admin:toggleAutoScroll", (msg: unknown) => {
        const on = boolField(msg, "on");
        if (on === undefined) {
          socket.emit("rehearsal:error", { error: "on must be a boolean" });
          return;
        }
        applyAndBroadcast(io, roomId, (s) => {
          s.autoScroll = on;
          s.autoScrollStartedAt = on ? Date.now() : null;
        });
      });
    }

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${username}`);
    });
  });
}
