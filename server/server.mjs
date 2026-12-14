#!/usr/bin/env node
// Engineering the Future — production server (Node.js ≥ 20, zero dependencies).
//  • serves the built platform from dist/
//  • stores anonymous survey responses (data/responses.jsonl)
//  • protected admin API: content editing, survey management, uploads, exports
// Configuration comes from environment variables or a .env file (see .env.example).
import { createServer } from 'node:http';
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { appendFile, mkdir, readFile, readdir, rename, stat, writeFile, unlink } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

// ---------- configuration ----------
function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv(join(ROOT, '.env'));

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const DIST = resolve(ROOT, process.env.STATIC_DIR || 'dist');
const DATA = resolve(ROOT, process.env.DATA_DIR || 'data');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || randomBytes(32).toString('hex');
const SESSION_HOURS = Number(process.env.SESSION_HOURS || 8);
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || 25);
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';

if (!ADMIN_PASSWORD) console.warn('[ETF] ADMIN_PASSWORD is not set — the admin panel is disabled until it is configured in .env');
if (!process.env.SESSION_SECRET) console.warn('[ETF] SESSION_SECRET is not set — a random one is used; admin sessions end when the server restarts');

const CONTENT_OVERRIDES = join(DATA, 'content');
const UPLOADS = join(DATA, 'uploads');
const RESPONSES = join(DATA, 'responses.jsonl');
const EVIDENCE = join(DATA, 'evidence.json');
await mkdir(CONTENT_OVERRIDES, { recursive: true });
await mkdir(UPLOADS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.csv': 'text/csv; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};

// ---------- helpers ----------
const json = (res, code, body, headers = {}) => {
  res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
};
const fail = (res, code, message) => json(res, code, { error: message });

async function readBody(req, limitBytes) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limitBytes) throw Object.assign(new Error('Request body too large'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}
async function readJsonBody(req, limit = 512 * 1024) {
  const raw = await readBody(req, limit);
  try { return JSON.parse(raw.toString('utf8') || '{}'); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}
async function writeAtomic(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, data);
  await rename(tmp, file);
}
const safeName = (name) => /^[a-z0-9][a-z0-9._-]{0,80}$/i.test(name) && !name.includes('..');
function within(base, p) { const r = resolve(base, p); return r === base || r.startsWith(base + sep) ? r : null; }

async function readContent(file) {
  const override = join(CONTENT_OVERRIDES, file);
  if (existsSync(override)) return JSON.parse(await readFile(override, 'utf8'));
  return JSON.parse(await readFile(join(DIST, 'content', file), 'utf8'));
}

// ---------- admin sessions (stateless HMAC tokens in an HttpOnly cookie) ----------
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${createHmac('sha256', SESSION_SECRET).update(body).digest('base64url')}`;
}
function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  return p.exp > Date.now() ? p : null;
}
function cookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
const isAdmin = (req) => !!verify(cookie(req, 'etf_admin'));
function passwordMatches(input) {
  const a = createHash('sha256').update(String(input)).digest();
  const b = createHash('sha256').update(ADMIN_PASSWORD).digest();
  return ADMIN_PASSWORD.length > 0 && timingSafeEqual(a, b);
}

// ---------- rate limiting (in memory, keyed by a hash of the IP; the IP itself is never stored) ----------
const buckets = new Map();
function limited(req, key, max, windowMs) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim();
  const id = key + createHash('sha256').update(ip).digest('hex').slice(0, 16);
  const now = Date.now();
  const b = buckets.get(id) ?? { n: 0, t: now };
  if (now - b.t > windowMs) { b.n = 0; b.t = now; }
  b.n++;
  buckets.set(id, b);
  return b.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now - b.t > 3600_000) buckets.delete(k); }, 600_000).unref();

// ---------- survey ----------
async function surveyConfig() { return readContent('m10-survey.json'); }

function validateAnswers(config, answers) {
  if (!answers || typeof answers !== 'object') return 'answers must be an object';
  const clean = {};
  for (const q of config.questions) {
    const v = answers[q.id];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) {
      if (q.required) return `Question "${q.id}" is required`;
      continue;
    }
    const ids = (q.options || []).map((o) => o.id);
    if (q.type === 'single') { if (!ids.includes(v)) return `Invalid option for "${q.id}"`; clean[q.id] = v; }
    else if (q.type === 'multi') {
      if (!Array.isArray(v) || v.some((x) => !ids.includes(x))) return `Invalid options for "${q.id}"`;
      if (q.max && v.length > q.max) return `Too many options for "${q.id}"`;
      clean[q.id] = [...new Set(v)];
    } else if (q.type === 'scale') {
      const n = Number(v); if (!Number.isInteger(n) || n < q.min || n > q.max) return `Out of range for "${q.id}"`; clean[q.id] = n;
    } else if (q.type === 'text') { clean[q.id] = String(v).slice(0, q.maxLength || 500).trim(); }
  }
  return clean;
}

async function readResponses() {
  if (!existsSync(RESPONSES)) return [];
  const lines = (await readFile(RESPONSES, 'utf8')).split('\n').filter(Boolean);
  return lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

function csvCell(v) { const s = v == null ? '' : Array.isArray(v) ? v.join('; ') : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }

// ---------- routes ----------
async function api(req, res, url) {
  const { pathname } = url;
  const method = req.method;

  if (pathname === '/api/health') return json(res, 200, { ok: true, time: new Date().toISOString(), admin: ADMIN_PASSWORD ? 'configured' : 'disabled' });

  // Public survey endpoints
  if (pathname === '/api/survey' && method === 'GET') return json(res, 200, await surveyConfig());

  if (pathname === '/api/survey/responses' && method === 'POST') {
    if (limited(req, 'resp', 20, 60_000)) return fail(res, 429, 'Too many submissions. Please wait a minute.');
    const config = await surveyConfig();
    if (config.status === 'closed') return fail(res, 403, 'This survey is closed.');
    const body = await readJsonBody(req, 64 * 1024);
    const clean = validateAnswers(config, body.answers);
    if (typeof clean === 'string') return fail(res, 422, clean);
    const record = { id: randomUUID(), createdAt: new Date().toISOString(), test: config.status !== 'open', source: body.source === 'qr' ? 'qr' : 'web', answers: clean };
    await appendFile(RESPONSES, JSON.stringify(record) + '\n');
    return json(res, 201, { ok: true, id: record.id, test: record.test });
  }

  if (pathname === '/api/survey/results' && method === 'GET') {
    const includeTest = url.searchParams.get('includeTest') === '1';
    const all = await readResponses();
    const rows = all.filter((r) => includeTest || !r.test).map(({ createdAt, answers, test, source }) => ({ createdAt, answers, test, source }));
    return json(res, 200, { count: rows.length, testCount: all.filter((r) => r.test).length, responses: rows, generatedAt: new Date().toISOString() });
  }

  if (pathname === '/api/survey/evidence' && method === 'GET') {
    return json(res, 200, existsSync(EVIDENCE) ? JSON.parse(await readFile(EVIDENCE, 'utf8')) : []);
  }

  // Admin authentication
  if (pathname === '/api/admin/login' && method === 'POST') {
    if (!ADMIN_PASSWORD) return fail(res, 503, 'Admin is disabled: set ADMIN_PASSWORD in .env and restart the server.');
    if (limited(req, 'login', 8, 15 * 60_000)) return fail(res, 429, 'Too many attempts. Try again in 15 minutes.');
    const { password } = await readJsonBody(req, 4096);
    if (!passwordMatches(password)) return fail(res, 401, 'Wrong password.');
    const token = sign({ sub: 'admin', exp: Date.now() + SESSION_HOURS * 3600_000 });
    const attrs = `Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${COOKIE_SECURE ? '; Secure' : ''}`;
    return json(res, 200, { ok: true }, { 'Set-Cookie': `etf_admin=${token}; ${attrs}` });
  }
  if (pathname === '/api/admin/logout' && method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': 'etf_admin=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict' });
  if (pathname === '/api/admin/session') return json(res, 200, { admin: isAdmin(req), enabled: !!ADMIN_PASSWORD });

  if (pathname.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return fail(res, 401, 'Not signed in.');
    // Same-origin check against CSRF for state-changing requests
    if (method !== 'GET') {
      const origin = req.headers.origin;
      if (origin && new URL(origin).host !== req.headers.host) return fail(res, 403, 'Cross-origin request refused.');
    }

    if (pathname === '/api/admin/content' && method === 'GET') {
      const files = (await readdir(join(DIST, 'content'))).filter((f) => f.endsWith('.json'));
      const overridden = existsSync(CONTENT_OVERRIDES) ? await readdir(CONTENT_OVERRIDES) : [];
      return json(res, 200, files.map((f) => ({ file: f, edited: overridden.includes(f) })));
    }
    const cm = pathname.match(/^\/api\/admin\/content\/([^/]+)$/);
    if (cm) {
      const file = decodeURIComponent(cm[1]);
      if (!safeName(file) || !file.endsWith('.json') || !existsSync(join(DIST, 'content', file))) return fail(res, 404, 'Unknown content file');
      if (method === 'GET') return json(res, 200, await readContent(file));
      if (method === 'PUT') {
        const data = await readJsonBody(req, 2 * 1024 * 1024);
        await writeAtomic(join(CONTENT_OVERRIDES, file), JSON.stringify(data, null, 2));
        return json(res, 200, { ok: true });
      }
      if (method === 'DELETE') {
        if (existsSync(join(CONTENT_OVERRIDES, file))) await unlink(join(CONTENT_OVERRIDES, file));
        return json(res, 200, { ok: true, reverted: true });
      }
    }

    if (pathname === '/api/admin/survey/export.csv' && method === 'GET') {
      const config = await surveyConfig();
      const all = await readResponses();
      const includeTest = url.searchParams.get('includeTest') === '1';
      const rows = all.filter((r) => includeTest || !r.test);
      const header = ['response_id', 'submitted_at', 'source', 'test', ...config.questions.map((q) => q.id)];
      const label = (q, v) => (q.options ? (Array.isArray(v) ? v.map((x) => q.options.find((o) => o.id === x)?.label ?? x) : q.options.find((o) => o.id === v)?.label ?? v) : v);
      const lines = [header, ...rows.map((r) => [r.id, r.createdAt, r.source, r.test, ...config.questions.map((q) => label(q, r.answers[q.id]))])];
      res.writeHead(200, { 'Content-Type': MIME['.csv'], 'Content-Disposition': `attachment; filename="internet-survey-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' });
      return res.end('﻿' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n'));
    }
    if (pathname === '/api/admin/survey/test-responses' && method === 'DELETE') {
      const keep = (await readResponses()).filter((r) => !r.test);
      await writeAtomic(RESPONSES, keep.map((r) => JSON.stringify(r)).join('\n') + (keep.length ? '\n' : ''));
      return json(res, 200, { ok: true, remaining: keep.length });
    }

    if (pathname === '/api/admin/upload' && method === 'POST') {
      const body = await readJsonBody(req, MAX_UPLOAD_MB * 1024 * 1024 * 1.4);
      const ext = extname(String(body.name || '')).toLowerCase();
      if (!MIME[ext] || ['.html', '.js', '.svg'].includes(ext)) return fail(res, 415, 'File type not allowed');
      const base = String(body.name).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+/, '').slice(0, 60) || 'file';
      const name = `${Date.now().toString(36)}-${base}`;
      const buf = Buffer.from(String(body.dataBase64 || ''), 'base64');
      if (!buf.length) return fail(res, 400, 'Empty file');
      await writeFile(join(UPLOADS, name), buf);
      const url = `/uploads/${name}`;
      if (body.kind === 'evidence') {
        const list = existsSync(EVIDENCE) ? JSON.parse(await readFile(EVIDENCE, 'utf8')) : [];
        list.push({ url, caption: String(body.caption || '').slice(0, 300), type: ext.match(/mp4|webm/) ? 'video' : 'image', addedAt: new Date().toISOString() });
        await writeAtomic(EVIDENCE, JSON.stringify(list, null, 2));
      }
      return json(res, 201, { ok: true, url, size: buf.length });
    }
    if (pathname === '/api/admin/uploads' && method === 'GET') {
      const files = await readdir(UPLOADS);
      return json(res, 200, await Promise.all(files.map(async (f) => ({ name: f, url: `/uploads/${f}`, size: (await stat(join(UPLOADS, f))).size }))));
    }
    if (pathname === '/api/admin/evidence' && method === 'PUT') {
      const list = await readJsonBody(req, 256 * 1024);
      if (!Array.isArray(list)) return fail(res, 400, 'Expected an array');
      await writeAtomic(EVIDENCE, JSON.stringify(list, null, 2));
      return json(res, 200, { ok: true });
    }
  }
  return fail(res, 404, 'Not found');
}

async function serveFile(req, res, file, cache) {
  try {
    const st = await stat(file);
    if (!st.isFile()) return false;
    const type = MIME[extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end(), true;
    res.end(await readFile(file));
    return true;
  } catch { return false; }
}

const SECURITY_HEADERS = {
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'self'",
};

const server = createServer(async (req, res) => {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Method not allowed');
    const path = decodeURIComponent(url.pathname);

    if (path.startsWith('/uploads/')) {
      const f = within(UPLOADS, normalize(path.slice('/uploads/'.length)));
      if (f && (await serveFile(req, res, f, 'public, max-age=86400'))) return;
      return fail(res, 404, 'Not found');
    }
    if (path.startsWith('/content/')) {
      const name = path.slice('/content/'.length);
      if (safeName(name) && existsSync(join(CONTENT_OVERRIDES, name)) && (await serveFile(req, res, join(CONTENT_OVERRIDES, name), 'no-cache'))) return;
    }
    const target = within(DIST, normalize(path === '/' ? 'index.html' : path.slice(1)));
    const cache = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
    if (target && (await serveFile(req, res, target, cache))) return;
    // Unknown non-file paths fall back to the app shell (hash routing handles the rest)
    if (!extname(path)) return void (await serveFile(req, res, join(DIST, 'index.html'), 'no-cache'));
    return fail(res, 404, 'Not found');
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error('[ETF]', e);
    if (!res.headersSent) fail(res, status, status === 500 ? 'Server error' : e.message);
  }
});

if (!existsSync(join(DIST, 'index.html'))) {
  console.error(`[ETF] ${DIST}/index.html not found. Run "npm run build" first.`);
  process.exit(1);
}
server.listen(PORT, HOST, () => console.log(`[ETF] Engineering the Future is running at http://localhost:${PORT}`));
