# Architecture

## Stack (chosen after checking the build environment)
- **React 19 + TypeScript**, bundled by **esbuild** (code splitting, lazy-loaded pages and modules, minification). Vite was not available offline; esbuild gives the same output with a single dependency.
- **Plain, structured CSS** with design tokens (`src/styles/tokens.css`) instead of Tailwind — fewer dependencies, full control of the brand system.
- **No 3D library.** The hero chip, the RescueBot 360° model and the isometric campus are drawn with Canvas 2D / SVG and a small perspective projector. This keeps the bundle small (~480 KB total JS+CSS, split into chunks) and runs on ordinary laptops and phones. Reduced-motion users get still frames.
- **Charts** are accessible SVG/HTML components (`src/components/Charts.tsx`), each with a hidden data table for screen readers.
- **QR codes** are generated locally (`src/lib/qr.ts`, verified with a QR decoder for versions 1–10).
- **Backend:** `server/server.mjs`, Node.js only, no npm packages. JSON-lines storage for responses, HMAC-signed HttpOnly admin cookie, password from `.env`, rate limits, same-origin check, strict Content-Security-Policy.
- **Offline:** generated service worker (`src/sw.template.js`) precaches the app shell, fonts, content and code. Content is network-first, so admin edits appear immediately online and the last version is used offline. The survey API is never cached.

## Routing
Hash routing (`#/projects/rescuebot`) so the site works on any static host, in a sub-folder and offline.

## Module isolation
Every module is lazy-loaded and wrapped in an error boundary, so a fault in one exhibit cannot break the platform. Each module reads its own content file and validates it.

## Honesty rules built into the code
- Downloads appear as downloadable only when a file or generator exists (also enforced by a unit test).
- The survey dashboard never shows statistics before real responses exist; demonstration data is generated only on request and labelled on screen, in the CSV file name and in the PDF report.
- In draft status, survey answers are stored as *test* responses and excluded from results.
- Build status per module is a checklist edited by a person, not a computed “100%”.
