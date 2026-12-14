// Content layer. All academic content lives in /content/*.json so it can be
// replaced (by hand, or from the admin panel) without touching program code.
// Every file is validated on load; a malformed file produces a readable error
// instead of a broken page.
import { useEffect, useState } from 'react';

export type ModuleStatus = 'ready' | 'in-development' | 'content-in-preparation' | 'coming-soon';
export type DownloadStatus = 'available' | 'in-preparation';

export interface Reference {
  id: string;
  title: string;
  publisher: string;
  url?: string;
  kind: 'organisation' | 'company' | 'university' | 'publication' | 'historical';
  note?: string;
}

export interface DownloadItem {
  id: string;
  title: string;
  format: string;
  status: DownloadStatus;
  file?: string;        // relative to site root, e.g. "downloads/brand-identity-guide.pdf"
  generated?: string;   // in-app generator key, e.g. "fishbone-svg"
  note?: string;
}

export interface ChecklistItem { label: string; done: boolean; }

export interface ModuleMeta {
  id: string;            // "m09"
  number: string;        // "09"
  slug: string;          // "popular-inventions"
  title: string;
  subtitle: string;
  exhibit: string;       // exhibit type, e.g. "Digital Museum"
  academicTask: string;
  academicObjective: string;
  summary: string;
  status: ModuleStatus;
  checklist: ChecklistItem[];
  downloads: DownloadItem[];
  references: string[];  // Reference ids
}

export interface Portfolio {
  project: { name: string; slogan: string; type: string; tagline: string; edition: string };
  student: {
    fullName: string; university: string; faculty: string; field: string;
    group: string; academicYear: string; course: string; subject: string; portfolio: string; photo?: string;
  };
  stats: { projects: number; hours: number };
  modules: ModuleMeta[];
  references: Reference[];
  centralDownloads: DownloadItem[];
}

export class ContentError extends Error {}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new ContentError(msg);
}
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

export function validatePortfolio(data: unknown): Portfolio {
  assert(data && typeof data === 'object', 'portfolio.json: not an object');
  const d = data as Portfolio;
  assert(isStr(d.project?.name), 'portfolio.json: project.name missing');
  assert(isStr(d.student?.fullName), 'portfolio.json: student.fullName missing');
  assert(Array.isArray(d.modules) && d.modules.length > 0, 'portfolio.json: modules[] missing');
  const statuses: ModuleStatus[] = ['ready', 'in-development', 'content-in-preparation', 'coming-soon'];
  const refIds = new Set((d.references || []).map((r) => r.id));
  d.modules.forEach((m, i) => {
    const where = `portfolio.json: modules[${i}]`;
    for (const k of ['id', 'number', 'slug', 'title', 'subtitle', 'academicTask'] as const) assert(isStr(m[k]), `${where}.${k} missing`);
    assert(statuses.includes(m.status), `${where}.status must be one of ${statuses.join(', ')}`);
    assert(Array.isArray(m.checklist), `${where}.checklist must be an array`);
    assert(Array.isArray(m.downloads), `${where}.downloads must be an array`);
    m.downloads.forEach((dl, j) => {
      assert(dl.status !== 'available' || isStr(dl.file) || isStr(dl.generated), `${where}.downloads[${j}] is "available" but has no file`);
    });
    (m.references || []).forEach((r) => assert(refIds.has(r), `${where}.references: unknown reference id "${r}"`));
  });
  return d;
}

const cache = new Map<string, Promise<unknown>>();

export function fetchJson<T>(path: string, validate?: (d: unknown) => T): Promise<T> {
  const key = path;
  if (!cache.has(key)) {
    const p = fetch(`./content/${path}`, { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new ContentError(`Could not load content/${path} (HTTP ${r.status})`);
        return r.json();
      })
      .then((d) => (validate ? validate(d) : (d as T)));
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return cache.get(key) as Promise<T>;
}

export function invalidateContent(path?: string): void {
  if (path) cache.delete(path);
  else cache.clear();
}

export interface Loadable<T> { data?: T; error?: string; loading: boolean; }

export function useContent<T>(path: string, validate?: (d: unknown) => T): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ loading: true });
  useEffect(() => {
    let alive = true;
    setState({ loading: true });
    fetchJson<T>(path, validate)
      .then((data) => alive && setState({ data, loading: false }))
      .catch((e: Error) => alive && setState({ error: e.message, loading: false }));
    return () => { alive = false; };
  }, [path]);
  return state;
}

export const usePortfolio = () => useContent<Portfolio>('portfolio.json', validatePortfolio);

export function completion(m: ModuleMeta): { done: number; total: number } {
  return { done: m.checklist.filter((c) => c.done).length, total: m.checklist.length };
}

export const STATUS_LABEL: Record<ModuleStatus, string> = {
  ready: 'Ready',
  'in-development': 'In development',
  'content-in-preparation': 'Content in preparation',
  'coming-soon': 'Coming soon',
};
export const STATUS_CLASS: Record<ModuleStatus, string> = {
  ready: 'status--ready',
  'in-development': 'status--dev',
  'content-in-preparation': 'status--prep',
  'coming-soon': 'status--concept',
};
