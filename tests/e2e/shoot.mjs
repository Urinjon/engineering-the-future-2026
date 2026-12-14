// Usage: node tests/e2e/shoot.mjs <baseUrl> <outDir> <w>x<h> path1 path2 ...
import { chromium } from 'playwright';
const [base, out, size, ...paths] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const errors = [];
for (const p of paths) {
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${p}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${p}: ${e.message}`));
  await page.goto(`${base}/?nointro#${p}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-visible')));
  await page.waitForTimeout(700);
  const name = (p.replace(/[/?=#]+/g, '_').replace(/^_|_$/g, '') || 'home') + `-${w}.png`;
  await page.screenshot({ path: `${out}/${name}`, fullPage: process.env.FULL === '1' });
  await page.close();
}
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
