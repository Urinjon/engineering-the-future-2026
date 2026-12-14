# Content schema
All files are in `public/content/`. Edit them in a text editor or in **Admin → Content files** (validated before saving; edits are stored in `data/content/` and can be reverted).

## portfolio.json
- `project`, `student`, `stats` — platform identity. Add `student.photo` (path to an uploaded image) only with the student's real portrait.
- `modules[]` — one per exhibit: `id, number, slug, title, subtitle, exhibit, academicTask, academicObjective, summary`,
  `status` (`ready` | `in-development` | `content-in-preparation` | `coming-soon`),
  `checklist[] {label, done}`, `downloads[]`, `references[]` (ids from `references`).
- `downloads[]`: `{id, title, format, status: "available" | "in-preparation", file?, generated?, note?}`. To publish a file: upload it in Admin → Files, put its address in `file` (e.g. `uploads/abc-presentation.pptx`), set `status` to `available`.
- `references[]`: `{id, kind, title, publisher, url}`.

## Module files
| File | Module | Key fields |
|---|---|---|
| m09-inventions.json | 09 | `inventions[] {id, year, date, title, where, who, era, history, principle, impact, before, after, connections[], refs[]}`, `electronicsMap[]` |
| m10-survey.json | 10 | `status` draft/open/closed, `questions[] {id, type: single/multi/scale/text, text, required, options[]}`, `filters[]` |
| m11-university.json | 11 | `districts[] {id, name, code, tagline, description, features[], notes}`, `conference {held, platform, date, recordingUrl}` |
| m12-rescuebot.json | 12 | `parts[]`, `subsystems[]`, `applications[]`, `specs[]` (all conceptual), `leaflet` |
| m13-smart-city.json | 13 | `zones[]`, `questions[] {id, zone, level 1–3, type, prompt, …}` — types: multiple-choice, vocabulary, reading (+passage), solution (options + answer index), complete (prompt with `___` + accept[]), match (pairs[]), arrange (words[] + answer) |
| m14-journey.json | 14 | `chapters[] {id, title, status, text, guide[]}` — paste the essay into `text` (blank line = new paragraph) and set `status` to `ready` |
| m15-timeline.json | 15 | `eras[]`, `milestones[] {id, year, title, icon, dependsOn[], who, what, when, where, why, how, refs[]}` |
| m16-fishbone.json | 16 | `problem`, `categories[] {id, name, side: top/bottom, causes[] {cause, detail, solution, solutionDetail}}`, `comparison[]` |
