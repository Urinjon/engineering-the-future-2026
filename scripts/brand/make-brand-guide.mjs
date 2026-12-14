// Renders the Brand Identity Guide (scripts/brand/brand-guide.html) to public/downloads/brand-identity-guide.pdf
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const html = fileURLToPath(new URL('./brand-guide.html', import.meta.url));
const out = fileURLToPath(new URL('../../public/downloads/brand-identity-guide.pdf', import.meta.url));
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.goto('file://' + html, { waitUntil: 'networkidle' });
await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log('Wrote', out);
