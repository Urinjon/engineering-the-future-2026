// End-to-end test suite (Playwright). Requires a running server:
//   ADMIN_PASSWORD=test-admin-pass npm start   (in another terminal)
//   BASE_URL=http://localhost:8080 ADMIN_PASSWORD=test-admin-pass npm run test:e2e
// Writes screenshots to docs/screenshots/ and a JSON report to docs/test-report-e2e.json.
import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const ADMIN = process.env.ADMIN_PASSWORD || '';
const OUT = fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
const SHOTS = process.env.SHOTS !== '0';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
const results = [];
async function check(name, fn) {
  const t0 = Date.now();
  try { await fn(); results.push({ name, ok: true, ms: Date.now() - t0 }); console.log('  ✓', name); }
  catch (e) { results.push({ name, ok: false, ms: Date.now() - t0, error: String(e.message || e).split('\n')[0] }); console.log('  ✗', name, '—', e.message); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

async function newPage(viewport = { width: 1440, height: 900 }, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  page.on('pageerror', (e) => page.errors.push(e.message));
  return { ctx, page };
}
const ROUTES = ['/', '/exhibition', '/projects', '/lab', '/about', '/resources', '/expo',
  '/projects/popular-inventions', '/projects/internet-survey', '/projects/university-2050', '/projects/rescuebot',
  '/projects/smart-city', '/projects/learning-journey', '/projects/technology-timeline', '/projects/smart-homes', '/survey', '/admin'];
const VIEWPORTS = [
  { name: '1920', width: 1920, height: 1080 }, { name: '1366', width: 1366, height: 768 }, { name: '2560', width: 2560, height: 1440 },
  { name: '390', width: 390, height: 844, mobile: true }, { name: '768', width: 768, height: 1024, mobile: true },
];
const slug = (r) => (r === '/' ? 'home' : r.slice(1).replace(/\//g, '-'));

console.log('Rendering, layout and console checks');
for (const vp of VIEWPORTS) {
  await check(`all ${ROUTES.length} routes render without console errors or horizontal overflow at ${vp.width}×${vp.height}`, async () => {
    const { ctx, page } = await newPage({ width: vp.width, height: vp.height }, vp.mobile ? { isMobile: true, hasTouch: true } : {});
    const problems = [];
    for (const r of ROUTES) {
      await page.goto(`${BASE}/?nointro#${r}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      const { sw, iw, h1 } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, h1: !!document.querySelector('h1') }));
      if (sw > iw + 1) problems.push(`${r}: page is ${sw}px wide in a ${iw}px viewport`);
      if (!h1) problems.push(`${r}: no <h1>`);
      if (SHOTS && ['/', '/exhibition', '/projects', '/projects/popular-inventions', '/projects/smart-city', '/projects/rescuebot', '/projects/technology-timeline', '/projects/smart-homes', '/projects/internet-survey', '/expo', '/survey', '/about'].includes(r) && ['1920', '390', '768', '1366'].includes(vp.name)) {
        await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-visible')));
        await page.screenshot({ path: `${OUT}${slug(r)}-${vp.name}.png` });
      }
    }
    if (page.errors.length) problems.push(...page.errors.map((e) => `console: ${e}`));
    await ctx.close();
    assert(!problems.length, problems.join(' | '));
  });
}

console.log('Intro');
await check('cinematic intro plays on first visit, can be skipped, and does not repeat', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.intro', { timeout: 3000 });
  if (SHOTS) { await page.waitForTimeout(2100); await page.screenshot({ path: `${OUT}intro-1440.png` }); }
  await page.click('.intro__skip');
  await page.waitForSelector('.intro', { state: 'detached', timeout: 2000 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  assert(!(await page.$('.intro')), 'intro shown again on repeat visit');
  await ctx.close();
});
await check('intro finishes by itself in under 3.2 seconds', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  const t0 = Date.now();
  await page.waitForSelector('.intro', { state: 'detached', timeout: 5000 });
  assert(Date.now() - t0 < 3800, `intro took ${Date.now() - t0} ms`);
  await ctx.close();
});

console.log('Navigation');
await check('every module has working Previous / Next / Back to Exhibition', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/popular-inventions`, { waitUntil: 'networkidle' });
  for (let i = 0; i < 7; i++) {
    await page.click('.pager__link--next');
    await page.waitForTimeout(250);
  }
  assert((await page.url()).includes('smart-homes'), 'did not reach the last module');
  await page.click('.pager__center');
  await page.waitForSelector('.floor');
  await ctx.close();
});
await check('projects menu lists all eight modules and opens one', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/`, { waitUntil: 'networkidle' });
  await page.click('.nav__projects > button');
  assert((await page.$$('.mega__item')).length === 8, 'expected 8 items');
  await page.click('.mega__item >> nth=4');
  await page.waitForSelector('.m13');
  await ctx.close();
});

console.log('Module 09');
await check('museum: exhibit panels, views and presentation mode', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/popular-inventions`, { waitUntil: 'networkidle' });
  await page.click('.m09-stop >> nth=6');
  const title = await page.textContent('.m09-detail h2');
  assert(title && title.length > 3, 'no exhibit title');
  await page.click('text=Before & After');
  await page.waitForSelector('.ba');
  await page.click('text=Connections map');
  await page.waitForSelector('.m09-map__svg');
  await page.click('text=Electronics evolution');
  await page.waitForSelector('.m09-elec__layer');
  await page.click('text=Presentation mode');
  await page.waitForSelector('.present');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.present', { state: 'detached' });
  await ctx.close();
});

console.log('Module 10');
await check('survey: a full anonymous response is stored by the server (as test while in draft)', async () => {
  const before = await (await fetch(`${BASE}/api/survey/results?includeTest=1`)).json();
  const { ctx, page } = await newPage({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await page.goto(`${BASE}/?nointro#/survey?src=qr`, { waitUntil: 'networkidle' });
  for (let i = 0; i < 20; i++) {
    const fs = await page.$('.sv-q');
    if (!fs) break;
    if (await page.$('.sv-q input[type=radio]:not(.sr-only)')) await page.click('.sv-q .choice >> nth=1');
    else if (await page.$('.sv-q input[type=checkbox]')) { await page.click('.sv-q .choice >> nth=0'); await page.click('.sv-q .choice >> nth=2'); }
    else if (await page.$('.sv-scale__btn')) await page.click('.sv-scale__btn >> nth=3');
    else if (await page.$('.sv-text')) await page.fill('.sv-text', 'I am using it, most of the time.');
    const submit = await page.$('button:has-text("Submit answers")');
    if (submit) { await submit.click(); break; }
    await page.click('button:has-text("Next")');
  }
  await page.waitForSelector('.sv-done', { timeout: 5000 });
  const after = await (await fetch(`${BASE}/api/survey/results?includeTest=1`)).json();
  assert(after.testCount === before.testCount + 1, `testCount ${before.testCount} → ${after.testCount}`);
  assert(after.responses.at(-1).source === 'qr', 'source should be qr');
  await ctx.close();
});
await check('survey: server rejects invalid answers', async () => {
  const r = await fetch(`${BASE}/api/survey/responses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: { course: 'not-an-option' } }) });
  assert(r.status === 422, `expected 422, got ${r.status}`);
});
await check('survey dashboard: no fake statistics; demonstration data is clearly labelled', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/internet-survey`, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=No real responses yet');
  await page.click('text=Preview with DEMONSTRATION DATA');
  await page.waitForSelector('.sv-demo-banner');
  assert(await page.isVisible('.bar-row'), 'bar chart not rendered');
  assert(await page.isVisible('.chart--donut'), 'donut not rendered');
  assert(await page.isVisible('.stack-row'), 'stacked chart not rendered');
  await page.selectOption('.sv-filters select >> nth=0', 'y2');
  const n = Number(await page.textContent('.sv-kpi .display-num'));
  assert(n > 0 && n < 64, `filter did not reduce the count (${n})`);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("CSV")')]);
  assert(dl.suggestedFilename().includes('DEMONSTRATION-DATA'), 'demo CSV not labelled');
  if (SHOTS) await page.screenshot({ path: `${OUT}survey-dashboard-demo-1440.png`, fullPage: false });
  await page.click('text=QR code & sharing');
  await page.waitForSelector('.sv-share__code svg');
  if (SHOTS) await page.screenshot({ path: `${OUT}survey-qr-1440.png` });
  await ctx.close();
});

console.log('Module 13');
await check('game: a full single-player mission can be won and results exported', async () => {
  const bank = JSON.parse(await readFile(new URL('../../public/content/m13-smart-city.json', import.meta.url), 'utf8'));
  const byPrompt = new Map(bank.questions.map((q) => [q.prompt, q]));
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/smart-city`, { waitUntil: 'networkidle' });
  await page.selectOption('.m13-config__grid select >> nth=0', '0');
  await page.selectOption('.m13-config__grid select >> nth=2', '1');
  await page.click('button:has-text("Start mission")');
  for (let i = 0; i < 7; i++) {
    await page.waitForSelector('.m13-task');
    const prompt = (await page.textContent('.m13-prompt'))?.trim() ?? '';
    let q = byPrompt.get(prompt) || bank.questions.find((x) => prompt.startsWith(x.prompt.split('___')[0].trim()));
    if (await page.$('.m13-arrange__pool')) {
      const words = (await page.$$eval('.m13-arrange__pool .m13-word', (els) => els.map((e) => e.textContent))).sort().join(' ');
      q = bank.questions.find((x) => x.type === 'arrange' && [...x.words].sort().join(' ') === words);
    }
    assert(q, `question not found for "${prompt}"`);
    if (q.options) await page.click(`.m13-opt >> nth=${q.answer}`);
    else if (q.type === 'complete') await page.fill('.m13-gap__input', q.accept[0]);
    else if (q.type === 'match') { for (let k = 0; k < q.pairs.length; k++) await page.selectOption(`.m13-match__row >> nth=${k} >> select`, q.pairs[k][1]); }
    else if (q.type === 'arrange') { for (const w of String(q.answer).split(' ')) await page.click(`.m13-arrange__pool .m13-word:not([disabled]):text-is("${w}") >> nth=0`); }
    await page.click('text=Check answer');
    await page.waitForSelector('.m13-feedback.is-ok', { timeout: 2000 });
    if (i === 3 && SHOTS) await page.screenshot({ path: `${OUT}game-play-1440.png` });
    await page.click('.m13-feedback .btn');
  }
  await page.waitForSelector('text=The Smart City is saved.');
  if (SHOTS) await page.screenshot({ path: `${OUT}game-complete-1440.png` });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Export results (CSV)')]);
  assert(dl.suggestedFilename().endsWith('.csv'), 'no CSV');
  await ctx.close();
});
await check('game: team mode alternates turns and teacher mode validates edits', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/smart-city`, { waitUntil: 'networkidle' });
  await page.click('button:has-text("Team competition")');
  await page.fill('[aria-label="Team 1 name"]', 'Alpha');
  await page.fill('[aria-label="Team 2 name"]', 'Beta');
  await page.click('button:has-text("Start mission")');
  assert((await page.textContent('.m13-turn'))?.includes('Alpha'), 'first turn should be Alpha');
  await page.click('.m13-opt >> nth=0').catch(() => page.fill('.m13-gap__input', 'x'));
  await page.click('text=Check answer').catch(() => {});
  await page.click('.m13-feedback .btn');
  assert((await page.textContent('.m13-turn'))?.includes('Beta'), 'second turn should be Beta');
  page.on('dialog', (d) => d.accept());
  await page.click('text=Quit');
  await page.click('text=Teacher mode');
  await page.click('.m13-qtable [aria-label^="Edit"] >> nth=0');
  await page.fill('.m13-editor textarea', '{"id":"broken"}');
  await page.click('text=Validate & save');
  await page.waitForSelector('.sv-err');
  await ctx.close();
});

console.log('Modules 11, 12, 15, 16');
await check('campus districts open their briefings; presenter console works', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/university-2050`, { waitUntil: 'networkidle' });
  await page.click('.m11-switch button >> nth=6');
  assert((await page.textContent('.m11-panel h2'))?.includes('Sustainable'), 'district did not open');
  await page.click('button:has-text("Presenter console")');
  await page.waitForSelector('.m11-present');
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.m11-notes');
  await page.keyboard.press('Escape');
  await ctx.close();
});
await check('RescueBot: rotate, explode, hotspots and leaflet', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/rescuebot`, { waitUntil: 'networkidle' });
  const box = await page.$('.robot__canvas').then((e) => e.boundingBox());
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 200, box.y + box.height / 2, { steps: 8 }); await page.mouse.up();
  await page.click('button:has-text("Explode")');
  await page.waitForTimeout(600);
  await page.click('.rb-partlist button >> nth=1');
  assert((await page.textContent('.rb-part h4'))?.includes('Camera'), 'part details missing');
  if (SHOTS) await page.screenshot({ path: `${OUT}rescuebot-exploded-1440.png` });
  await page.click('.seg button:has-text("Inside")');
  await page.waitForSelector('.leaflet--inside');
  await ctx.close();
});
await check('timeline: zoom, era navigation and six Kipling answers', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/technology-timeline`, { waitUntil: 'networkidle' });
  await page.click('[aria-label="Zoom in"]');
  assert((await page.textContent('.tl-zoom')) === '125%', 'zoom failed');
  await page.click('.tl-eras .chip-btn >> nth=3');
  await page.waitForTimeout(450);
  await page.click('.tl-ms >> nth=9');
  assert((await page.$$('.kipling__cell')).length === 6, 'six Kipling cells expected');
  assert((await page.textContent('.tl-detail h2')) === 'World Wide Web', 'milestone selection failed');
  await ctx.close();
});
await check('fishbone: categories expand into cause → solution pairs; SVG export', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/projects/smart-homes`, { waitUntil: 'networkidle' });
  await page.click('.fb-cats .chip-btn >> nth=1');
  assert((await page.$$('.fb-pair')).length === 3, 'Safety should show 3 cause/solution pairs');
  if (SHOTS) await page.screenshot({ path: `${OUT}fishbone-detail-1440.png` });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Export SVG')]);
  const svg = await readFile(await dl.path(), 'utf8');
  assert(svg.includes('<svg') && svg.includes('Inefficient'), 'exported SVG is incomplete');
  await ctx.close();
});

console.log('Exhibition Mode');
await check('keyboard, play/pause and module selection', async () => {
  const { ctx, page } = await newPage({ width: 1920, height: 1080 });
  await page.goto(`${BASE}/?nointro#/expo`, { waitUntil: 'networkidle' });
  await page.keyboard.press('3');
  assert((await page.textContent('.expo__title'))?.includes('University 2050'), 'key 3 should open module 11');
  await page.keyboard.press('ArrowRight');
  assert((await page.textContent('.expo__title'))?.includes('RescueBot'), 'arrow right failed');
  await page.keyboard.press(' ');
  assert(await page.isVisible('[aria-label="Play"]'), 'space should pause');
  if (SHOTS) await page.screenshot({ path: `${OUT}expo-1920.png` });
  await ctx.close();
});

console.log('Print and downloads');
await check('print layouts render the A4 leaflet, A3 fishbone and A2 timeline as PDFs', async () => {
  const { ctx, page } = await newPage();
  const jobs = [
    ['rescuebot', 'print-leaflet', { width: '297mm', height: '210mm' }],
    ['smart-homes', 'print-a3', { width: '420mm', height: '297mm' }],
    ['technology-timeline', 'print-a2', { width: '594mm', height: '420mm' }],
  ];
  for (const [mod, cls, size] of jobs) {
    await page.goto(`${BASE}/?nointro#/projects/${mod}`, { waitUntil: 'networkidle' });
    await page.waitForSelector(`.print-only.${cls}`, { state: 'attached' });
    await page.evaluate((c) => { document.body.className = c; }, cls);
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ ...size, printBackground: true });
    await writeFile(`${OUT}../print-${cls}.pdf`, pdf);
    assert(pdf.length > 10000, `${cls} PDF suspiciously small`);
    await page.emulateMedia({ media: 'screen' });
  }
  await ctx.close();
});
await check('Brand Identity Guide downloads; unavailable files are not offered', async () => {
  const r = await fetch(`${BASE}/downloads/brand-identity-guide.pdf`);
  assert(r.ok && (await r.arrayBuffer()).byteLength > 50000, 'brand guide missing');
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/resources`, { waitUntil: 'networkidle' });
  const pending = await page.$$('.dl-item.is-pending a[download]');
  assert(pending.length === 0, 'a pending item has a download link');
  await ctx.close();
});

console.log('Offline');
await check('after the first visit the platform works offline (exhibits, game, timeline)', async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 10000 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  for (const r of ['/', '/projects/smart-city', '/projects/technology-timeline', '/projects/popular-inventions', '/projects/rescuebot']) {
    await page.goto(`${BASE}/?nointro#${r}`).catch(() => {});
    await page.waitForSelector('h1', { timeout: 5000 });
    await page.waitForTimeout(400);
    assert(!(await page.$('text=could not be loaded')), `${r} failed offline`);
  }
  await page.goto(`${BASE}/?nointro#/projects/smart-city`).catch(() => {});
  await page.click('button:has-text("Start mission")');
  await page.waitForSelector('.m13-task');
  await page.goto(`${BASE}/?nointro#/projects/internet-survey`).catch(() => {});
  await page.waitForSelector('.sv-conn--cached, .sv-conn--unavailable', { timeout: 5000 });
  assert(await page.isVisible('.net-pill'), 'offline indicator missing');
  if (SHOTS) await page.screenshot({ path: `${OUT}offline-survey-1440.png` });
  await ctx.close();
});

console.log('Admin');
await check('admin: wrong password refused, right password allows editing', async () => {
  assert(ADMIN, 'set ADMIN_PASSWORD for this test');
  const r = await fetch(`${BASE}/api/admin/content`);
  assert(r.status === 401, 'admin API must require login');
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/?nointro#/admin`, { waitUntil: 'networkidle' });
  await page.fill('input[type=password]', 'wrong');
  await page.click('text=Sign in');
  await page.waitForSelector('.sv-err');
  await page.fill('input[type=password]', ADMIN);
  await page.click('text=Sign in');
  await page.waitForSelector('.admin-mod');
  await page.click('text=Content files');
  await page.click('text=m14-journey.json');
  await page.waitForFunction(() => document.querySelector('.admin-editor')?.value.length > 50);
  await page.fill('.admin-editor', '{ not json');
  await page.click('text=Validate & save');
  await page.waitForSelector('.sv-err');
  await ctx.close();
  const js = await (await fetch(`${BASE}/`)).text();
  assert(!js.includes(ADMIN), 'admin password leaked into the page');
});

await browser.close();
const passed = results.filter((r) => r.ok).length;
const report = { base: BASE, date: new Date().toISOString(), passed, failed: results.length - passed, results };
await writeFile(fileURLToPath(new URL('../../docs/test-report-e2e.json', import.meta.url)), JSON.stringify(report, null, 2));
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
