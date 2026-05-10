# JaMoveo

JaMoveo is a web app for rehearsing with a band: a **shared song catalog**, **real-time rehearsal state** over WebSockets, and a **Live** view where admins cue songs and control auto-scroll while players and singers follow chords and lyrics on stage.

The API serves a curated catalog from `server/data/songs.json` and can **merge in songs imported from Tab4U** (stored in MongoDB) for search and playback.

## Features

- **Accounts** — Sign up as admin, player, or singer; JWT auth for REST and Socket.io.
- **Rehearsal room** — Admin-driven flow: search, pick a song, switch to live view, optional tempo-aligned auto-scroll.
- **Live stage UI** — Role-aware layout (chords + lyrics vs lyrics-only for singers).
- **Tab4U import** — Server-side fetch and parse of Tab4U chord pages into Mongo (admin REST or CLI); curated JSON wins if IDs collide.

## Stack

| Layer | Technology |
|--------|------------|
| API | Node.js, TypeScript, Express |
| Realtime | Socket.io (same HTTP server as Express) |
| Data | MongoDB (Mongoose), local `songs.json` catalog |
| Web | Vite, React, TypeScript, React Router |

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- [MongoDB](https://www.mongodb.com/) reachable from the machine running the server

## Getting started

### 1. Install dependencies

From the repository root:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 2. Configure the server

Create `server/.env` (this file is gitignored). Minimal example for local development:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/jamoveo
JWT_SECRET=your-long-random-secret-at-least-16-chars

# Optional
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
JWT_EXPIRES_SEC=604800

# Admin signup (only if you use POST /api/auth/signup/admin)
ADMIN_REGISTER_SECRET=another-secret-string
```

`JWT_SECRET` must be **at least 16 characters** or token signing will fail.

### 3. Configure the client (optional)

For non-default API URLs, create `client/.env`:

```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

If you omit these, the dev client assumes the API and socket run on **port 3000** when you open the app from `localhost`.

### 4. Run in development

From the repository root:

```bash
npm run dev
```

This starts the API + Socket.io (default **http://localhost:3000**) and the Vite dev server (default **http://localhost:5173**). Open the client URL in your browser.

### 5. Production build (client only)

```bash
npm run build --prefix client
```

Static output is written to `client/dist/`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Runs server and client in watch mode (uses `concurrently`) |
| `npm run dev:server` | API + Socket.io only |
| `npm run dev:client` | Vite dev server only |
| `npm run import-tab4u -- <args>` | Tab4U import CLI (see `server` scripts); delegates to the server package |

Server-only scripts (`npm run … --prefix server`): `dev`, `start`, `typecheck`, `import-tab4u`.

## Environment reference

### Server (`server/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret for signing JWTs (16+ characters) |
| `PORT` | No | HTTP port (default `3000`) |
| `CLIENT_ORIGIN` | No | CORS + Socket.io origin for the web app (default `http://localhost:5173`) |
| `JWT_EXPIRES_SEC` | No | Access token lifetime in seconds (default 7 days) |
| `ADMIN_REGISTER_SECRET` | For admin signup | Secret body for protected admin registration |
| `TAB4U_IMPORT_DELAY_MS` | No | Delay between Tab4U fetches (default `1400`) |
| `TAB4U_IMPORT_USER_AGENT` | No | User-Agent for Tab4U HTTP requests |

### Client (`client/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | REST API origin |
| `VITE_SOCKET_URL` | Socket.io origin (defaults follow `VITE_API_URL` or local dev heuristics) |

## Project layout

```
Jamoveo/
├── client/          # Vite + React SPA
├── server/          # Express API, Socket.io, workers
│   ├── data/        # songs.json (curated catalog)
│   └── src/
├── package.json     # Root orchestration (dev runs both apps)
└── README.md
```

## Catalog and imports

- **`server/data/songs.json`** — Curated list the server loads at startup. Restart the API after editing this file.
- **MongoDB `ImportedSong`** — Tab4U imports; merged into search and song-by-id when Mongo is connected. Importing duplicate Tab4U URLs after parser changes may require re-import.

Tab4U content and terms of use are the **operator’s responsibility**.

## Health check

With the server running:

```bash
curl -s http://localhost:3000/api/health
```

Expected: JSON with `{ "ok": true, "service": "jamoveo-server" }`.
