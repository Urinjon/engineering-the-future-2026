# ENGINEERING THE FUTURE — 2026
**Explore. Create. Communicate.** — Interactive English Language & Engineering Portfolio
Student: Farangiza Faxritdinovna Ismoilova · Group 30k-25 · Islam Karimov Tashkent State Technical University

## Quick start (Windows / macOS / Linux)
Requirements: **Node.js 20 or newer** (https://nodejs.org).

The ZIP already contains a production build in `dist/`, so the platform runs without installing anything:

- Windows: double-click `start.bat`
- macOS / Linux: `./start.sh`
- or: `node server/server.mjs`

Open **http://localhost:8080**.

To enable the admin panel and the survey administration, copy `.env.example` to `.env` and set `ADMIN_PASSWORD` and `SESSION_SECRET`, then restart.

## Development
```
npm install          # React, esbuild, TypeScript, Playwright, tsx
npm run build        # production build into dist/
npm run dev          # rebuild on change
npm start            # server on :8080
npm test             # unit tests (content validation, game, survey, QR, CSV)
npm run test:e2e     # browser tests; needs a running server, see tests/e2e/run.mjs
```

## What is where
| Path | Contents |
|---|---|
| `public/content/*.json` | **All academic content** — edit here or in Admin → Content files |
| `src/modules/m09…m16` | The eight exhibits, each with its own interaction model |
| `src/pages` | Home, Exhibition, Projects, Interactive Lab, About, Resources, Exhibition Mode, Admin |
| `server/server.mjs` | Zero-dependency Node server: static files, survey API, admin API |
| `data/` (created at runtime) | Survey responses, edited content, uploads — back this folder up |
| `docs/` | Screenshots, test reports, deployment and offline guides |

See `ARCHITECTURE.md`, `CONTENT_SCHEMA.md`, `PROJECT_STATUS.md`, `docs/DEPLOYMENT.md`, `docs/OFFLINE.md`.
