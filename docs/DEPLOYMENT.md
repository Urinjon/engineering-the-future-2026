# Hosting
The platform needs Node.js ≥ 20 for the survey and admin features. Any VPS or Node host works (e.g. a university server, Render, Railway, Fly.io, a small VPS).

1. Upload the project (or `git clone`), run `npm install && npm run build` (or use the included `dist/`).
2. Create `.env` from `.env.example`: set `ADMIN_PASSWORD`, `SESSION_SECRET`, and `COOKIE_SECURE=true` behind HTTPS.
3. Start: `node server/server.mjs` (keep it running with pm2, systemd or the host's process manager).
4. Put HTTPS in front (Caddy, Nginx, or the host's built-in TLS). The server reads `X-Forwarded-For` only for rate limiting.
5. Back up the `data/` folder — it holds survey responses, edited content and uploads.

**Static-only hosting** (GitHub Pages, Netlify): upload `dist/`. All exhibits, the game and print layouts work; the survey cannot accept answers and the admin panel is unavailable — the interface says so clearly.

For the survey QR code, open *Internet Survey → QR code & sharing* and enter the public address of the site.
