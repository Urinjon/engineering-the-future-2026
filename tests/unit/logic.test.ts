// Unit tests for the platform's pure logic. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeQr } from '../../src/lib/qr.ts';
import { buildRound, checkAnswer, cityHealth, scoreFor, validateBank, type Bank } from '../../src/lib/game.ts';
import { countOptions, crossTab, demonstrationData, missingRequired, validateConfig, answeredCount } from '../../src/lib/survey.ts';
import { toCsv } from '../../src/lib/files.ts';
import { validatePortfolio } from '../../src/lib/content.ts';

const json = (f: string) => JSON.parse(readFileSync(new URL(`../../public/content/${f}`, import.meta.url), 'utf8'));

test('all content files are valid', () => {
  const p = validatePortfolio(json('portfolio.json'));
  assert.equal(p.modules.length, 8);
  assert.equal(p.stats.hours, 76);
  validateConfig(json('m10-survey.json'));
  const bank = validateBank(json('m13-smart-city.json'));
  assert.ok(bank.questions.length >= 30, 'bank must hold at least 30 questions');
  for (const f of ['m09-inventions.json', 'm11-university.json', 'm12-rescuebot.json', 'm14-journey.json', 'm15-timeline.json', 'm16-fishbone.json']) json(f);
});

test('no download is marked available without a real file or generator', () => {
  const p = json('portfolio.json');
  for (const d of [...p.centralDownloads, ...p.modules.flatMap((m: { downloads: unknown[] }) => m.downloads)] as { status: string; file?: string; generated?: string; id: string }[]) {
    if (d.status !== 'available') continue;
    assert.ok(d.file || d.generated, `${d.id} has no file`);
    if (d.file) assert.doesNotThrow(() => readFileSync(new URL(`../../public/${d.file}`, import.meta.url)), `${d.file} missing`);
  }
});

test('every Kipling milestone answers all six questions', () => {
  for (const m of json('m15-timeline.json').milestones) for (const k of ['who', 'what', 'when', 'where', 'why', 'how']) assert.ok(m[k], `${m.id}.${k}`);
});

test('QR encoder: size grows with version and finder patterns are present', () => {
  const q = encodeQr('https://example.org/#/survey?src=qr');
  assert.equal(q.size, q.version * 4 + 17);
  const finder = (r: number, c: number) => q.modules[r][c] && q.modules[r][c + 6] && q.modules[r + 6][c] && q.modules[r + 2][c + 2] && !q.modules[r + 1][c + 1];
  assert.ok(finder(0, 0) && finder(0, q.size - 7) && finder(q.size - 7, 0));
  assert.throws(() => encodeQr('x'.repeat(400)));
});

const bank = validateBank(json('m13-smart-city.json')) as Bank;

test('game: answers are checked per task type', () => {
  for (const q of bank.questions) {
    let good: unknown;
    if (q.options) good = q.answer;
    else if (q.type === 'complete') good = ` ${q.accept![0].toUpperCase()} `;
    else if (q.type === 'match') good = Object.fromEntries(q.pairs!);
    else if (q.type === 'arrange') good = String(q.answer).split(' ');
    assert.equal(checkAnswer(q, good as never), true, `${q.id} correct answer rejected`);
    assert.equal(checkAnswer(q, undefined), false);
  }
  const arr = bank.questions.find((q) => q.type === 'arrange')!;
  assert.equal(checkAnswer(arr, [...arr.words!].reverse()), false);
});

test('game: scoring, round building and city health', () => {
  const q = bank.questions.find((x) => x.level === 2)!;
  assert.equal(scoreFor(q, false, 10, 30), 0);
  assert.equal(scoreFor(q, true, null, null), 20);
  assert.equal(scoreFor(q, true, 30, 30), 30);
  const round = buildRound(bank, { perZone: 2, maxLevel: 3, shuffle: () => 0.5 });
  assert.equal(round.length, bank.zones.length * 2);
  assert.equal(cityHealth(bank, round, []), 0.25);
  const all = round.map((r) => ({ qid: r.id, zone: r.zone, correct: true, points: 10, team: 0, seconds: 1 }));
  assert.equal(cityHealth(bank, round, all), 1);
  assert.ok(buildRound(bank, { perZone: 5, maxLevel: 1 }).every((x) => x.level === 1));
});

test('game: invalid banks are rejected with a readable message', () => {
  const bad = structuredClone(json('m13-smart-city.json'));
  bad.questions[0].answer = 99;
  assert.throws(() => validateBank(bad), /answer must be an option index/);
  const bad2 = structuredClone(json('m13-smart-city.json'));
  bad2.questions.push({ ...bad2.questions[0] });
  assert.throws(() => validateBank(bad2), /duplicated/);
});

test('survey: aggregation, cross-tabs and required fields', () => {
  const cfg = validateConfig(json('m10-survey.json'));
  const rows = [
    { createdAt: '', answers: { course: 'y2', hours: '4to6', purposes: ['study', 'video'], control: 4 } },
    { createdAt: '', answers: { course: 'y2', hours: 'gt8', purposes: ['video'], control: 2 } },
    { createdAt: '', answers: { course: 'y1', hours: '4to6', purposes: ['study'] } },
  ];
  const hours = cfg.questions.find((q) => q.id === 'hours')!;
  assert.deepEqual(countOptions(hours, rows).map((c) => c.value), [0, 0, 2, 0, 1]);
  const purposes = cfg.questions.find((q) => q.id === 'purposes')!;
  assert.equal(countOptions(purposes, rows).find((c) => c.label.startsWith('Video'))!.value, 2);
  assert.equal(answeredCount(cfg.questions.find((q) => q.id === 'control')!, rows), 2);
  const ct = crossTab(rows, cfg.questions.find((q) => q.id === 'course')!, hours);
  assert.deepEqual(ct.groups[1].values, [0, 0, 1, 0, 1]);
  assert.ok(missingRequired(cfg, {}).includes('course'));
  const demo = demonstrationData(cfg, 20);
  assert.equal(demo.length, 20);
  assert.ok(demo.every((r) => r.source === 'demo'));
});

test('CSV export escapes quotes, commas and line breaks', () => {
  const csv = toCsv([['a', 'b,c', 'say "hi"', 'x\ny']]);
  assert.equal(csv, '﻿a,"b,c","say ""hi""","x\ny"');
});
