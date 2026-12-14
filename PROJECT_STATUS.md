# Project status — 14 December 2026 (stage 1 complete, stage 2 functional core built)

## Built and working
- Design system (brand palette, Inter / Inter Display / mono fonts stored locally), logo mark, Brand Identity Guide PDF.
- Cinematic intro (≈2.4 s, Skip Intro, shown once), Home with interactive real-time 3D chip, Exhibition floor plan, Projects index, Interactive Lab, Student Profile, Resources & Download Center, Exhibition Mode (fullscreen, autoplay, keyboard 1–8 / ← → / Space / F, touch swipe), 404.
- Module shell for all eight modules: Previous / Next / Back to Exhibition / Fullscreen / Download Materials, current-module indicator, honest build checklist, sources.
- **M09** museum: timeline of 12 inventions, History / How it works / Impact / Before & After, connections map, electronics evolution map, presentation mode.
- **M10** survey platform: anonymous questionnaire (desktop + phone page), locally generated QR code, server storage, automatic counting, filters, bar / donut / stacked charts, CSV export, printable PDF report, evidence gallery, offline queue, draft/open/closed status.
- **M11** isometric campus with 7 districts, presenter console (timer, speaker notes, fullscreen), Zoom / Meet / Teams link, conference status (“Not yet held”).
- **M12** RescueBot launch page: 360° rotatable model, exploded view, 8 hotspots, subsystems, control-architecture diagram, conceptual spec table, two-sided A4 tri-fold leaflet (print / PDF).
- **M13** Smart City game: 7 task types, single and team mode, timer, scoring with time bonus, 3 levels, living city map, City Health + Energy / Safety / Connectivity indicators, completion animation, results table, local leaderboard, CSV export, restart, teacher question manager (edit / add / delete / import / export, validation). Starter bank of 35 questions.
- **M14** editorial journal layout, 7 chapters, timeline linked to all modules.
- **M15** zoom / drag Kipling timeline (10 milestones × 6 questions), eras, dependency lines, A2 print infographic.
- **M16** interactive fishbone (6 categories, 15 causes → solutions), problem–solution comparison, SVG export, A3 print.
- Node server: survey API with validation and rate limit, admin (password from .env, signed HttpOnly cookie), content editing with validation and revert, uploads, CSV export, deletion of test responses.
- Offline support (service worker), print CSS (A4 / A3 / A2), reduced-motion support, keyboard access, error boundaries.

## Tests (see docs/test-report-e2e.json and `npm test`)
- Unit tests: **9 / 9 pass** (content validity, no false downloads, Kipling completeness, QR, game rules, scoring, survey aggregation, CSV).
- Browser tests: **22 / 24 pass** on the last run. All 17 routes at 1920×1080, 1366×768, 2560×1440, 390×844 and 768×1024 render with **no console errors and no horizontal overflow**; intro, navigation, museum, survey submission, dashboard, team game, campus, RescueBot, fishbone, Exhibition Mode, print PDFs, downloads, offline and admin checks pass.
- Two checks still fail in the automated suite and need attention:
  1. *Full single-player game run* — the game was played to “The Smart City is saved.” several times in a separate script, but the automated check is intermittent when the page is reopened after a finished mission (under investigation: possible state issue after returning to the same URL).
  2. *Timeline click by test robot* — a larger click area was added for milestones after the last run; needs re-running.
- Lighthouse was **not** run (not available in the build environment); no score is claimed.
- QR codes were verified with an independent decoder (OpenCV) for versions 1–10.

## Missing content (waiting for ChatGPT / the student)
- M09: the original Module 9 presentation (PPTX/PDF) — exhibit texts are sourced drafts until then.
- M10: approved final questions (current set is marked draft); real responses; photo/video evidence. Switch the survey to **Open** in Admin when ready.
- M11: approved presentation text; the real video-conference session (date, platform, recording link).
- M12: approval of leaflet wording.
- M13: approval or replacement of the starter question bank.
- M14: the reflective essay (all 7 chapters).
- M15 / M16: approval of milestone selection and analysis text.
- Downloads in preparation: Popular Inventions PPTX/PDF, Internet Survey report, University 2050 presentation, Reflective Writing, Complete Academic Portfolio.
- Student portrait (not added; no substitute image is used).
- Existing ENGINEERING THE FUTURE logo was not provided, so a new mark was designed; replace `public/icons/logo-mark.svg` and `LogoMark` in `src/components/Chrome.tsx` if an official logo exists.

## Next tasks
1. Fix the two failing browser checks and re-run `npm run test:e2e`.
2. Integrate content from ChatGPT as it arrives (no code changes needed — edit the JSON files).
3. Deploy to a Node host with HTTPS; open the survey; collect responses.
4. Run Lighthouse on the deployed site and record real scores.
5. Optional: `npm install` and `npm run typecheck` (React type packages were not available in the offline build environment, so full type-checking of the UI was not run here; core logic is covered by unit tests).
