// Survey domain logic: types, aggregation, offline queue, demonstration data.
import { load, save } from './storage';

export type QType = 'single' | 'multi' | 'scale' | 'text';
export interface Option { id: string; label: string; }
export interface Question {
  id: string; type: QType; text: string; required?: boolean; options?: Option[];
  max?: number; min?: number; minLabel?: string; maxLabel?: string; maxLength?: number;
}
export interface SurveyConfig {
  status: 'draft' | 'open' | 'closed'; title: string; intro: string; draftNotice?: string;
  filters: string[]; questions: Question[];
}
export type Answers = Record<string, string | string[] | number>;
export interface ResponseRow { createdAt: string; answers: Answers; test?: boolean; source?: string; }

export function validateConfig(d: unknown): SurveyConfig {
  const c = d as SurveyConfig;
  if (!c || !Array.isArray(c.questions) || !c.questions.length) throw new Error('m10-survey.json: questions[] missing');
  const ids = new Set<string>();
  c.questions.forEach((q, i) => {
    if (!q.id || ids.has(q.id)) throw new Error(`m10-survey.json: questions[${i}].id missing or duplicated`);
    ids.add(q.id);
    if (!['single', 'multi', 'scale', 'text'].includes(q.type)) throw new Error(`m10-survey.json: questions[${i}].type invalid`);
    if ((q.type === 'single' || q.type === 'multi') && !q.options?.length) throw new Error(`m10-survey.json: questions[${i}] needs options`);
    if (q.type === 'scale' && (q.min == null || q.max == null)) throw new Error(`m10-survey.json: questions[${i}] needs min and max`);
  });
  return c;
}

/** Client-side check mirroring the server's validation, for instant feedback. */
export function missingRequired(config: SurveyConfig, a: Answers): string[] {
  return config.questions.filter((q) => {
    if (!q.required) return false;
    const v = a[q.id];
    return v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
  }).map((q) => q.id);
}

export function countOptions(q: Question, rows: ResponseRow[]): { label: string; value: number }[] {
  if (q.type === 'scale') {
    const out = [];
    for (let v = q.min!; v <= q.max!; v++) out.push({ label: String(v), value: rows.filter((r) => r.answers[q.id] === v).length });
    return out;
  }
  return (q.options ?? []).map((o) => ({
    label: o.label,
    value: rows.filter((r) => {
      const v = r.answers[q.id];
      return Array.isArray(v) ? v.includes(o.id) : v === o.id;
    }).length,
  }));
}

export function answeredCount(q: Question, rows: ResponseRow[]): number {
  return rows.filter((r) => {
    const v = r.answers[q.id];
    return v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
  }).length;
}

export function scaleMean(q: Question, rows: ResponseRow[]): number | null {
  const vals = rows.map((r) => r.answers[q.id]).filter((v): v is number => typeof v === 'number');
  return vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100 : null;
}

export function crossTab(rows: ResponseRow[], groupQ: Question, valueQ: Question) {
  const cats = countOptions(valueQ, []).map((c) => c.label);
  const valueIds = valueQ.type === 'scale'
    ? Array.from({ length: valueQ.max! - valueQ.min! + 1 }, (_, i) => valueQ.min! + i)
    : (valueQ.options ?? []).map((o) => o.id);
  const groups = (groupQ.options ?? []).map((g) => {
    const inGroup = rows.filter((r) => r.answers[groupQ.id] === g.id);
    return {
      label: g.label,
      values: valueIds.map((vid) => inGroup.filter((r) => {
        const v = r.answers[valueQ.id];
        return Array.isArray(v) ? v.includes(vid as string) : v === vid;
      }).length),
    };
  });
  return { categories: cats, groups };
}

// ---------- offline queue: answers given without a connection are kept on the device ----------
const QUEUE_KEY = 'surveyQueue';
export interface Queued { answers: Answers; source: string; savedAt: string; }
export const getQueue = () => load<Queued[]>(QUEUE_KEY, []);
export const setQueue = (q: Queued[]) => save(QUEUE_KEY, q);

export async function submitAnswers(answers: Answers, source: string): Promise<{ ok: true; test: boolean } | { ok: false; queued: boolean; error?: string }> {
  try {
    const res = await fetch('./api/survey/responses', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers, source }),
    });
    if (res.ok) { const b = await res.json(); return { ok: true, test: !!b.test }; }
    const b = await res.json().catch(() => ({}));
    // 404/405: this copy of the platform has no survey server (e.g. GitHub Pages) — say so instead of queueing forever
    if (res.status === 404 || res.status === 405) return { ok: false, queued: false, error: 'This copy of the platform is a static website without the survey server, so answers cannot be saved here. Please use the survey link provided by the organiser.' };
    if (res.status >= 500) throw new Error(b.error || 'Server unavailable');
    return { ok: false, queued: false, error: b.error || `Error ${res.status}` };
  } catch {
    setQueue([...getQueue(), { answers, source, savedAt: new Date().toISOString() }]);
    return { ok: false, queued: true };
  }
}

export async function flushQueue(): Promise<number> {
  const q = getQueue();
  if (!q.length || !navigator.onLine) return 0;
  let sent = 0;
  const remaining: Queued[] = [];
  for (const item of q) {
    try {
      const res = await fetch('./api/survey/responses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: item.answers, source: item.source }) });
      if (res.ok) sent++;
      else if (res.status >= 500 || res.status === 404) remaining.push(item);
      // 4xx: invalid against current questions — dropped rather than retried forever
    } catch { remaining.push(item); }
  }
  setQueue(remaining);
  return sent;
}

// ---------- demonstration data (clearly labelled; never mixed with real data) ----------
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function demonstrationData(config: SurveyConfig, n = 64): ResponseRow[] {
  const rnd = mulberry32(2026);
  const pick = <T,>(arr: T[], weights?: number[]) => {
    const w = weights ?? arr.map(() => 1);
    let x = rnd() * w.reduce((s, v) => s + v, 0);
    for (let i = 0; i < arr.length; i++) { x -= w[i]; if (x <= 0) return arr[i]; }
    return arr[arr.length - 1];
  };
  return Array.from({ length: n }, (_, i) => {
    const a: Answers = {};
    config.questions.forEach((q) => {
      if (q.type === 'single') a[q.id] = pick(q.options!.map((o) => o.id), q.options!.map((_, k) => 1 + ((k * 7 + q.id.length) % 4)));
      else if (q.type === 'multi') {
        const k = 1 + Math.floor(rnd() * Math.min(3, q.max ?? 3));
        a[q.id] = [...new Set(Array.from({ length: k }, () => pick(q.options!.map((o) => o.id))))];
      } else if (q.type === 'scale') a[q.id] = q.min! + Math.floor(rnd() * (q.max! - q.min! + 1));
    });
    return { createdAt: new Date(Date.UTC(2026, 10, 1) + i * 3_600_000).toISOString(), answers: a, source: 'demo' };
  });
}
