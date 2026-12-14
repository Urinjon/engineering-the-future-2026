// Production build: bundles src/ with esbuild (code splitting, minification),
// copies public/ into dist/, and generates the offline service worker with a
// precache manifest of every built file.
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const watch = process.argv.includes('--watch');

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function writeServiceWorker() {
  const files = (await walk(dist))
    .map((f) => relative(dist, f).split(sep).join('/'))
    .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.startsWith('downloads/'))
    .sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(await readFile(join(dist, f)));
  const version = hash.digest('hex').slice(0, 12);
  const template = await readFile(join(root, 'src', 'sw.template.js'), 'utf8');
  const sw = template
    .replace('__VERSION__', version)
    .replace('__PRECACHE__', JSON.stringify(['./', ...files], null, 0));
  await writeFile(join(dist, 'sw.js'), sw);
  return { version, count: files.length };
}

async function build() {
  const t0 = Date.now();
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await cp(join(root, 'public'), dist, { recursive: true });
  const result = await esbuild.build({
    entryPoints: { app: join(root, 'src', 'main.tsx') },
    outdir: join(dist, 'assets'),
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: !watch,
    sourcemap: watch ? 'inline' : false,
    target: ['es2020'],
    jsx: 'automatic',
    loader: { '.css': 'css' },
    entryNames: '[name]-[hash]',
    chunkNames: 'chunks/[name]-[hash]',
    assetNames: 'media/[name]-[hash]',
    metafile: true,
    define: { 'process.env.NODE_ENV': watch ? '"development"' : '"production"' },
    logLevel: 'warning',
  });
  // Inject hashed entry files into index.html
  const outputs = Object.keys(result.metafile.outputs).map((p) => relative(dist, join(root, p)).split(sep).join('/'));
  const js = outputs.find((p) => /^assets\/app-.*\.js$/.test(p));
  const css = outputs.find((p) => /^assets\/app-.*\.css$/.test(p));
  let html = await readFile(join(dist, 'index.html'), 'utf8');
  html = html
    .replace('<!--APP_CSS-->', css ? `<link rel="stylesheet" href="./${css}">` : '')
    .replace('<!--APP_JS-->', `<script type="module" src="./${js}"></script>`);
  await writeFile(join(dist, 'index.html'), html);
  const sw = await writeServiceWorker();
  let bytes = 0;
  for (const f of await walk(join(dist, 'assets'))) bytes += (await stat(f)).size;
  console.log(`Built in ${Date.now() - t0} ms · JS/CSS ${(bytes / 1024).toFixed(0)} KB · SW ${sw.version} (${sw.count} files precached)`);
}

await build();
if (watch) {
  const { watch: fsWatch } = await import('node:fs');
  let timer;
  fsWatch(join(root, 'src'), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => build().catch((e) => console.error(e.message)), 150);
  });
  console.log('Watching src/ for changes…');
}
