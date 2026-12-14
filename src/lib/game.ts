// Mission: Save the Smart City — pure game logic (no UI), unit-tested.

export type TaskType = 'multiple-choice' | 'match' | 'complete' | 'vocabulary' | 'reading' | 'solution' | 'arrange';
export const TASK_LABEL: Record<TaskType, string> = {
  'multiple-choice': 'Multiple choice', match: 'Match the terms', complete: 'Complete the sentence',
  vocabulary: 'Technical vocabulary', reading: 'Reading comprehension', solution: 'Identify the correct solution', arrange: 'Arrange the words',
};
export interface Zone { id: string; name: string; icon: string; problem: string; restored: string; }
export interface Question {
  id: string; zone: string; level: 1 | 2 | 3; type: TaskType; prompt: string; explanation?: string; hint?: string;
  options?: string[]; answer?: number | string; accept?: string[]; pairs?: [string, string][]; words?: string[]; passage?: string;
}
export interface Bank { version: number; status?: string; note?: string; zones: Zone[]; questions: Question[]; }

export type Response = number | string | Record<string, string> | string[];

export function validateBank(d: unknown): Bank {
  const b = d as Bank;
  const err = (m: string) => { throw new Error(`Question bank: ${m}`); };
  if (!b || !Array.isArray(b.zones) || !Array.isArray(b.questions)) err('zones[] and questions[] are required');
  const zoneIds = new Set(b.zones.map((z) => z.id));
  const ids = new Set<string>();
  b.questions.forEach((q, i) => {
    const at = `questions[${i}] (${q?.id ?? '?'})`;
    if (!q.id || ids.has(q.id)) err(`${at}: id missing or duplicated`);
    ids.add(q.id);
    if (!zoneIds.has(q.zone)) err(`${at}: unknown zone "${q.zone}"`);
    if (![1, 2, 3].includes(q.level)) err(`${at}: level must be 1, 2 or 3`);
    if (!q.prompt) err(`${at}: prompt missing`);
    switch (q.type) {
      case 'multiple-choice': case 'vocabulary': case 'reading': case 'solution':
        if (!Array.isArray(q.options) || q.options.length < 2) err(`${at}: needs at least 2 options`);
        if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options!.length) err(`${at}: answer must be an option index`);
        if (q.type === 'reading' && !q.passage) err(`${at}: reading task needs a passage`);
        break;
      case 'complete':
        if (!Array.isArray(q.accept) || !q.accept.length) err(`${at}: accept[] with correct answers is required`);
        if (!q.prompt.includes('___')) err(`${at}: prompt must contain ___ for the gap`);
        break;
      case 'match':
        if (!Array.isArray(q.pairs) || q.pairs.length < 2) err(`${at}: needs at least 2 pairs`);
        break;
      case 'arrange':
        if (!Array.isArray(q.words) || q.words.length < 2 || typeof q.answer !== 'string') err(`${at}: needs words[] and answer text`);
        if (norm([...q.words!].sort().join(' ')) !== norm(String(q.answer).split(/\s+/).sort().join(' '))) err(`${at}: words do not match the answer`);
        break;
      default: err(`${at}: unknown type "${(q as Question).type}"`);
    }
  });
  return b;
}

export const norm = (s: string) => s.toLowerCase().replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ').trim();

export function checkAnswer(q: Question, r: Response | undefined): boolean {
  if (r === undefined || r === null) return false;
  switch (q.type) {
    case 'multiple-choice': case 'vocabulary': case 'reading': case 'solution':
      return r === q.answer;
    case 'complete':
      return typeof r === 'string' && (q.accept ?? []).some((a) => norm(a) === norm(r));
    case 'match': {
      const m = r as Record<string, string>;
      return (q.pairs ?? []).every(([t, d]) => m[t] === d);
    }
    case 'arrange':
      return Array.isArray(r) && norm(r.join(' ')) === norm(String(q.answer));
  }
}

export const LEVEL_POINTS = { 1: 10, 2: 20, 3: 30 } as const;

/** Points for an answer: level value, plus up to 50% time bonus when a timer is used. */
export function scoreFor(q: Question, correct: boolean, secondsLeft: number | null, limit: number | null): number {
  if (!correct) return 0;
  const base = LEVEL_POINTS[q.level];
  if (!limit || secondsLeft == null) return base;
  return base + Math.round((base / 2) * Math.max(0, Math.min(1, secondsLeft / limit)));
}

export interface RoundOptions { perZone: number; maxLevel: 1 | 2 | 3; shuffle?: () => number; }

/** Picks questions zone by zone, easiest first, so the city is repaired district by district. */
export function buildRound(bank: Bank, opts: RoundOptions): Question[] {
  const rnd = opts.shuffle ?? Math.random;
  const out: Question[] = [];
  for (const z of bank.zones) {
    const pool = bank.questions.filter((q) => q.zone === z.id && q.level <= opts.maxLevel);
    const shuffled = pool.map((q) => ({ q, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.q);
    out.push(...shuffled.slice(0, opts.perZone).sort((a, b) => a.level - b.level));
  }
  return out;
}

export interface AnswerRecord { qid: string; zone: string; correct: boolean; points: number; team: number; seconds: number; }

export function zoneHealth(zone: string, round: Question[], answers: AnswerRecord[]): number {
  const total = round.filter((q) => q.zone === zone).length;
  if (!total) return 1;
  return answers.filter((a) => a.zone === zone && a.correct).length / total;
}

/** City Health starts at 25% (backup systems) and rises with every repaired task. */
export function cityHealth(bank: Bank, round: Question[], answers: AnswerRecord[]): number {
  const zones = bank.zones.filter((z) => round.some((q) => q.zone === z.id));
  if (!zones.length) return 0.25;
  const avg = zones.reduce((s, z) => s + zoneHealth(z.id, round, answers), 0) / zones.length;
  return 0.25 + 0.75 * avg;
}

export const INDICATORS: { id: string; label: string; zones: string[] }[] = [
  { id: 'energy', label: 'Energy', zones: ['power', 'factory'] },
  { id: 'safety', label: 'Safety', zones: ['hospital', 'water', 'environment'] },
  { id: 'connectivity', label: 'Connectivity', zones: ['network', 'transport'] },
];
export function indicator(ids: string[], round: Question[], answers: AnswerRecord[]): number {
  const zs = ids.filter((z) => round.some((q) => q.zone === z));
  if (!zs.length) return 0.25;
  return 0.25 + 0.75 * (zs.reduce((s, z) => s + zoneHealth(z, round, answers), 0) / zs.length);
}
