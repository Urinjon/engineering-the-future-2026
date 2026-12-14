import { useEffect, useMemo, useRef, useState } from 'react';
import type { ModuleProps } from '../../app/App';
import { useContent } from '../../lib/content';
import { load, remove, save } from '../../lib/storage';
import { downloadCsv, downloadJson } from '../../lib/files';
import { toast, useReducedMotion } from '../../lib/hooks';
import {
  buildRound, checkAnswer, cityHealth, indicator, INDICATORS, scoreFor, TASK_LABEL, validateBank, zoneHealth,
  type AnswerRecord, type Bank, type Question, type Response, type Zone,
} from '../../lib/game';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { Icon } from '../../components/Icon';
import { CityMap } from './CityMap';

interface Team { name: string; score: number; correct: number; answered: number; }
interface Settings { mode: 'single' | 'team'; teams: string[]; timer: number; maxLevel: 1 | 2 | 3; perZone: number; }
interface Board { name: string; score: number; health: number; date: string; mode: string; }

const BANK_KEY = 'm13Bank';
const DEFAULT_SETTINGS: Settings = { mode: 'single', teams: ['Team Volt', 'Team Ohm'], timer: 45, maxLevel: 3, perZone: 3 };

export default function SmartCity({ portfolio, module }: ModuleProps) {
  const { data: defaultBank, error, loading } = useContent<Bank>('m13-smart-city.json', validateBank);
  const [localBank, setLocalBank] = useState<Bank | null>(() => { try { const b = load<Bank | null>(BANK_KEY, null); return b ? validateBank(b) : null; } catch { return null; } });
  const bank = localBank ?? defaultBank;
  const [phase, setPhase] = useState<'setup' | 'play' | 'end' | 'teacher'>('setup');
  const [settings, setSettings] = useState<Settings>(() => load('m13Settings', DEFAULT_SETTINGS));
  const [round, setRound] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  const start = () => {
    if (!bank) return;
    const r = buildRound(bank, { perZone: settings.perZone, maxLevel: settings.maxLevel });
    if (!r.length) { toast('No questions match these settings'); return; }
    save('m13Settings', settings);
    setRound(r); setAnswers([]);
    const names = settings.mode === 'team' ? settings.teams.map((t, i) => t.trim() || `Team ${i + 1}`) : ['Player'];
    setTeams(names.map((name) => ({ name, score: 0, correct: 0, answered: 0 })));
    setPhase('play');
  };

  return (
    <ModuleShell portfolio={portfolio} module={module} generators={{}} heroArt={bank ? <div className="hero-art-box m13-heroart"><CityMap zones={bank.zones} health={{}} active={null} compact /></div> : undefined}>
      {loading && <Loading label="Booting the city" />}
      {error && !localBank && <ContentErrorView message={error} />}
      {bank && (
        <section className="m13" aria-label="Mission: Save the Smart City">
          {phase === 'setup' && <Setup bank={bank} settings={settings} setSettings={setSettings} onStart={start} onTeacher={() => setPhase('teacher')} edited={!!localBank} />}
          {phase === 'play' && (
            <Play bank={bank} round={round} settings={settings} teams={teams} setTeams={setTeams} answers={answers} setAnswers={setAnswers}
              onEnd={() => setPhase('end')} onQuit={() => setPhase('setup')} />
          )}
          {phase === 'end' && <End bank={bank} round={round} answers={answers} teams={teams} settings={settings} onRestart={start} onSetup={() => setPhase('setup')} />}
          {phase === 'teacher' && defaultBank && (
            <Teacher bank={bank} defaultBank={defaultBank} edited={!!localBank}
              onSave={(b) => { setLocalBank(b); save(BANK_KEY, b); toast('Question bank saved on this device'); }}
              onReset={() => { setLocalBank(null); remove(BANK_KEY); toast('Restored the default question bank'); }}
              onClose={() => setPhase('setup')} />
          )}
        </section>
      )}
    </ModuleShell>
  );
}

// ---------------------------------------------------------------- Setup
function Setup({ bank, settings, setSettings, onStart, onTeacher, edited }: { bank: Bank; settings: Settings; setSettings: (s: Settings) => void; onStart: () => void; onTeacher: () => void; edited: boolean }) {
  const s = settings;
  const upd = (p: Partial<Settings>) => setSettings({ ...s, ...p });
  const available = bank.questions.filter((q) => q.level <= s.maxLevel).length;
  const roundSize = bank.zones.reduce((n, z) => n + Math.min(s.perZone, bank.questions.filter((q) => q.zone === z.id && q.level <= s.maxLevel).length), 0);
  const board = load<Board[]>('m13Board', []);
  return (
    <div className="container m13-setup">
      <div className="m13-brief">
        <span className="eyebrow">Mission briefing</span>
        <h2>The city is failing.</h2>
        <p className="lead">Seven districts of the Smart City have broken down. Every correct answer repairs part of the city. Restore City Health above 70% to complete the mission.</p>
        <ul className="m13-zonelist">
          {bank.zones.map((z) => (
            <li key={z.id}><Icon name={z.icon} size={18} className="amber" /><span><strong>{z.name}.</strong> <span className="muted">{z.problem}</span></span></li>
          ))}
        </ul>
        {edited && <p className="notice notice--cyan" style={{ marginTop: 16 }}><Icon name="edit" /> Using the question bank edited on this device.</p>}
      </div>
      <div className="m13-config frame frame--pad">
        <h3>Mission settings</h3>
        <div className="field"><span>Mode</span>
          <div className="seg" role="group">
            <button aria-pressed={s.mode === 'single'} onClick={() => upd({ mode: 'single' })}><Icon name="user" size={14} /> Single player</button>
            <button aria-pressed={s.mode === 'team'} onClick={() => upd({ mode: 'team' })}><Icon name="users" size={14} /> Team competition</button>
          </div>
        </div>
        {s.mode === 'team' && (
          <div className="m13-teams">
            {s.teams.map((t, i) => (
              <div key={i} className="m13-teams__row">
                <input className="input" aria-label={`Team ${i + 1} name`} value={t} maxLength={24} onChange={(e) => upd({ teams: s.teams.map((x, j) => (j === i ? e.target.value : x)) })} />
                {s.teams.length > 2 && <button className="btn btn--icon btn--ghost" aria-label="Remove team" onClick={() => upd({ teams: s.teams.filter((_, j) => j !== i) })}><Icon name="x" size={16} /></button>}
              </div>
            ))}
            {s.teams.length < 4 && <button className="btn btn--sm btn--ghost" onClick={() => upd({ teams: [...s.teams, `Team ${s.teams.length + 1}`] })}><Icon name="plus" size={14} /> Add team</button>}
            <p className="muted small">Teams take turns: each task goes to the next team.</p>
          </div>
        )}
        <div className="m13-config__grid">
          <label className="field"><span>Timer per task</span>
            <select className="select" value={s.timer} onChange={(e) => upd({ timer: Number(e.target.value) })}>
              <option value={0}>No timer</option><option value={30}>30 seconds</option><option value={45}>45 seconds</option><option value={60}>60 seconds</option><option value={90}>90 seconds</option>
            </select>
          </label>
          <label className="field"><span>Difficulty</span>
            <select className="select" value={s.maxLevel} onChange={(e) => upd({ maxLevel: Number(e.target.value) as 1 | 2 | 3 })}>
              <option value={1}>Level 1 · Basic</option><option value={2}>Up to Level 2 · Intermediate</option><option value={3}>Up to Level 3 · Advanced</option>
            </select>
          </label>
          <label className="field"><span>Tasks per district</span>
            <select className="select" value={s.perZone} onChange={(e) => upd({ perZone: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <p className="mono muted small">{roundSize} tasks in this mission · {available} available at this level · {bank.questions.length} in the bank</p>
        <div className="row" style={{ marginTop: 20 }}>
          <button className="btn btn--primary" onClick={onStart}>Start mission <Icon name="arrow-right" size={16} className="arrow" /></button>
          <button className="btn btn--ghost" onClick={onTeacher}><Icon name="edit" size={16} /> Teacher mode</button>
        </div>
        {board.length > 0 && (
          <div className="m13-board">
            <span className="label">Results on this device</span>
            <ol>{board.slice(0, 5).map((b, i) => <li key={i}><span>{b.name}</span><span className="mono">{b.score} pts · {Math.round(b.health * 100)}%</span></li>)}</ol>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Play
function Play({ bank, round, settings, teams, setTeams, answers, setAnswers, onEnd, onQuit }: {
  bank: Bank; round: Question[]; settings: Settings; teams: Team[]; setTeams: (t: Team[]) => void;
  answers: AnswerRecord[]; setAnswers: (a: AnswerRecord[]) => void; onEnd: () => void; onQuit: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [response, setResponse] = useState<Response | undefined>(undefined);
  const [feedback, setFeedback] = useState<{ correct: boolean; points: number; timeout?: boolean } | null>(null);
  const [left, setLeft] = useState(settings.timer);
  const startedAt = useRef(Date.now());
  const q = round[idx];
  const zone = bank.zones.find((z) => z.id === q.zone)!;
  const teamIdx = settings.mode === 'team' ? idx % teams.length : 0;
  const health = cityHealth(bank, round, answers);
  const zoneMap = Object.fromEntries(bank.zones.map((z) => [z.id, zoneHealth(z.id, round, answers)]));

  useEffect(() => { setResponse(undefined); setFeedback(null); setLeft(settings.timer); startedAt.current = Date.now(); }, [idx, settings.timer]);
  useEffect(() => {
    if (!settings.timer || feedback) return;
    if (left <= 0) { submit(true); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, feedback, settings.timer]);

  const submit = (timeout = false) => {
    if (feedback) return;
    // Arrange tasks keep "index:word" ids in the UI (words can repeat); the engine compares plain words
    const r = q.type === 'arrange' && Array.isArray(response) ? response.map((p) => p.slice(p.indexOf(':') + 1)) : response;
    const correct = !timeout && checkAnswer(q, r);
    const points = scoreFor(q, correct, settings.timer ? left : null, settings.timer || null);
    setFeedback({ correct, points, timeout });
    setAnswers([...answers, { qid: q.id, zone: q.zone, correct, points, team: teamIdx, seconds: Math.round((Date.now() - startedAt.current) / 1000) }]);
    setTeams(teams.map((t, i) => (i === teamIdx ? { ...t, score: t.score + points, correct: t.correct + (correct ? 1 : 0), answered: t.answered + 1 } : t)));
  };
  const next = () => (idx + 1 >= round.length ? onEnd() : setIdx(idx + 1));
  const ready = response !== undefined && response !== '' && !(Array.isArray(response) && response.length === 0)
    && !(q.type === 'match' && Object.keys(response as Record<string, string>).length < q.pairs!.length)
    && !(q.type === 'arrange' && (response as string[]).length < q.words!.length);

  return (
    <div className="m13-play">
      <div className="m13-city">
        <CityMap zones={bank.zones} health={zoneMap} active={q.zone} />
        <div className="m13-meters">
          <Meter label="City Health" value={health} big />
          {INDICATORS.map((ind) => <Meter key={ind.id} label={ind.label} value={indicator(ind.zones, round, answers)} />)}
        </div>
      </div>
      <div className="container m13-taskwrap">
        <div className="m13-hud">
          <span className="mono">TASK {idx + 1}/{round.length}</span>
          <div className="m13-scores">
            {teams.map((t, i) => <span key={i} className={`m13-score${i === teamIdx ? ' is-turn' : ''}`}>{t.name} <strong className="mono">{t.score}</strong></span>)}
          </div>
          {settings.timer > 0 && (
            <span className={`m13-timer mono${left <= 10 && !feedback ? ' is-low' : ''}`} role="timer" aria-live="off"><Icon name="timer" size={16} /> {left}s</span>
          )}
          <button className="btn btn--sm btn--ghost" onClick={() => confirm('Quit this mission? Progress will be lost.') && onQuit()}>Quit</button>
        </div>
        {settings.timer > 0 && <div className="m13-timebar"><span style={{ width: `${(left / settings.timer) * 100}%` }} /></div>}
        <article className="m13-task frame frame--pad" key={q.id}>
          <div className="m13-task__head">
            <span className="eyebrow"><Icon name={zone.icon} size={14} /> {zone.name}</span>
            <span className="label">{TASK_LABEL[q.type]} · Level {q.level} · {({ 1: 10, 2: 20, 3: 30 } as const)[q.level]} pts</span>
          </div>
          {settings.mode === 'team' && <p className="m13-turn">Turn: <strong>{teams[teamIdx].name}</strong></p>}
          <TaskView q={q} response={response} setResponse={setResponse} locked={!!feedback} />
          {!feedback ? (
            <div className="row m13-task__actions">
              <button className="btn btn--primary" disabled={!ready} onClick={() => submit()}>Check answer</button>
              {q.hint && <span className="muted mono small">Hint: {q.hint}</span>}
            </div>
          ) : (
            <div className={`m13-feedback${feedback.correct ? ' is-ok' : ' is-bad'}`} role="status">
              <strong>{feedback.correct ? `Correct! +${feedback.points} points. ${zone.name} systems recovering.` : feedback.timeout ? 'Time is up.' : 'Not quite.'}</strong>
              {!feedback.correct && <p>Correct answer: <strong>{correctText(q)}</strong></p>}
              {q.explanation && <p className="muted">{q.explanation}</p>}
              <button className="btn btn--primary" onClick={next} autoFocus>{idx + 1 >= round.length ? 'See mission result' : 'Next task'} <Icon name="arrow-right" size={16} /></button>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

function correctText(q: Question): string {
  if (q.options && typeof q.answer === 'number') return q.options[q.answer];
  if (q.type === 'complete') return q.accept!.join(' / ');
  if (q.type === 'arrange') return String(q.answer);
  if (q.type === 'match') return q.pairs!.map(([a, b]) => `${a} → ${b}`).join('; ');
  return '';
}

function Meter({ label, value, big }: { label: string; value: number; big?: boolean }) {
  const pct = Math.round(value * 100);
  return (
    <div className={`meter2${big ? ' meter2--big' : ''}`} role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <span className="label">{label}</span>
      <span className="meter2__val mono">{pct}%</span>
      <span className="meter2__track"><span className="meter2__fill" style={{ width: `${pct}%`, background: pct >= 70 ? 'var(--cyan)' : pct >= 45 ? 'var(--amber)' : 'var(--danger)' }} /></span>
    </div>
  );
}

function shuffled<T>(arr: T[], seed: string): T[] {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) & 0x7fffffff; const j = h % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function TaskView({ q, response, setResponse, locked }: { q: Question; response: Response | undefined; setResponse: (r: Response | undefined) => void; locked: boolean }) {
  if (q.options) {
    return (
      <div>
        {q.passage && <blockquote className="m13-passage">{q.passage}</blockquote>}
        <p className="m13-prompt">{q.prompt}</p>
        <div className="m13-options">
          {q.options.map((o, i) => {
            const state = locked ? (i === q.answer ? ' is-correct' : i === response ? ' is-wrong' : '') : '';
            return (
              <button key={i} className={`m13-opt${response === i ? ' is-picked' : ''}${state}`} disabled={locked} onClick={() => setResponse(i)} aria-pressed={response === i}>
                <span className="mono">{String.fromCharCode(65 + i)}</span>{o}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (q.type === 'complete') {
    const [a, b] = q.prompt.split('___');
    return (
      <p className="m13-prompt m13-gap">
        {a}<input className="input m13-gap__input" aria-label="Missing word" value={(response as string) ?? ''} disabled={locked} autoFocus
          onChange={(e) => setResponse(e.target.value)} />{b}
      </p>
    );
  }
  if (q.type === 'match') {
    const defs = shuffled(q.pairs!.map((p) => p[1]), q.id);
    const m = (response as Record<string, string>) ?? {};
    return (
      <div>
        <p className="m13-prompt">{q.prompt}</p>
        <div className="m13-match">
          {q.pairs!.map(([term, def]) => (
            <label key={term} className={`m13-match__row${locked ? (m[term] === def ? ' is-correct' : ' is-wrong') : ''}`}>
              <span className="m13-match__term">{term}</span>
              <Icon name="arrow-right" size={14} className="muted" />
              <select className="select" disabled={locked} value={m[term] ?? ''} onChange={(e) => {
                const nextMap = { ...m, [term]: e.target.value };
                if (!e.target.value) delete nextMap[term];
                setResponse(Object.keys(nextMap).length ? nextMap : undefined);
              }}>
                <option value="">Choose…</option>
                {defs.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
          ))}
        </div>
      </div>
    );
  }
  if (q.type === 'arrange') {
    const picked = (response as string[]) ?? [];
    const pool = shuffled(q.words!.map((w, i) => `${i}:${w}`), q.id);
    const usedIdx = new Set(picked.map((p) => p.split(':')[0]));
    return (
      <div>
        <p className="m13-prompt">{q.prompt}</p>
        <div className="m13-arrange__line" aria-label="Your sentence">
          {picked.length === 0 && <span className="muted">Tap the words in order…</span>}
          {picked.map((p) => (
            <button key={p} className="m13-word is-placed" disabled={locked} onClick={() => setResponse(picked.filter((x) => x !== p).length ? picked.filter((x) => x !== p) : undefined)}>{p.slice(p.indexOf(':') + 1)}</button>
          ))}
        </div>
        <div className="m13-arrange__pool">
          {pool.map((p) => <button key={p} className="m13-word" disabled={locked || usedIdx.has(p.split(':')[0])} onClick={() => setResponse([...picked, p])}>{p.slice(p.indexOf(':') + 1)}</button>)}
        </div>
      </div>
    );
  }
  return null;
}

// ---------------------------------------------------------------- End
function End({ bank, round, answers, teams, settings, onRestart, onSetup }: { bank: Bank; round: Question[]; answers: AnswerRecord[]; teams: Team[]; settings: Settings; onRestart: () => void; onSetup: () => void }) {
  const health = cityHealth(bank, round, answers);
  const success = health >= 0.7;
  const reduced = useReducedMotion();
  const zoneMap = Object.fromEntries(bank.zones.map((z) => [z.id, zoneHealth(z.id, round, answers)]));
  const ranked = [...teams].sort((a, b) => b.score - a.score);
  const saved = useRef(false);
  useEffect(() => {
    if (saved.current) return; saved.current = true;
    const board = load<Board[]>('m13Board', []);
    const entries = teams.map((t) => ({ name: t.name, score: t.score, health, date: new Date().toISOString(), mode: settings.mode }));
    save('m13Board', [...board, ...entries].sort((a, b) => b.score - a.score).slice(0, 10));
  }, [teams, health, settings.mode]);
  const exportResults = () => {
    const rows: unknown[][] = [['task', 'question_id', 'district', 'team', 'correct', 'points', 'seconds']];
    answers.forEach((a, i) => rows.push([i + 1, a.qid, bank.zones.find((z) => z.id === a.zone)?.name, teams[a.team]?.name, a.correct ? 'yes' : 'no', a.points, a.seconds]));
    rows.push([], ['team', 'score', 'correct', 'answered']);
    teams.forEach((t) => rows.push([t.name, t.score, t.correct, t.answered]));
    rows.push([], ['city_health_percent', Math.round(health * 100)]);
    downloadCsv(`smart-city-results-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`, rows);
  };
  return (
    <div className={`m13-end${success ? ' is-success' : ''}${reduced ? '' : ' is-animated'}`}>
      <div className="m13-city"><CityMap zones={bank.zones} health={zoneMap} active={null} celebrate={success} /></div>
      <div className="container m13-end__body">
        <span className={`status ${success ? 'status--ready' : 'status--prep'}`}>{success ? 'Mission complete' : 'Mission partly complete'}</span>
        <h2 className="m13-end__title">{success ? 'The Smart City is saved.' : 'The city is still recovering.'}</h2>
        <p className="lead">City Health: <strong className="mono">{Math.round(health * 100)}%</strong>. {success ? 'All critical systems are back online.' : 'Restore City Health above 70% to complete the mission. Try again!'}</p>
        <div className="table-wrap">
          <table className="table m13-results">
            <thead><tr><th>#</th><th>{settings.mode === 'team' ? 'Team' : 'Player'}</th><th>Score</th><th>Correct</th><th>Accuracy</th></tr></thead>
            <tbody>{ranked.map((t, i) => <tr key={t.name}><td className="mono">{i + 1}</td><td>{i === 0 && settings.mode === 'team' && <Icon name="trophy" size={14} className="amber" />} {t.name}</td><td className="mono">{t.score}</td><td className="mono">{t.correct}/{t.answered}</td><td className="mono">{t.answered ? Math.round((t.correct / t.answered) * 100) : 0}%</td></tr>)}</tbody>
          </table>
        </div>
        <ul className="m13-zonestatus">
          {bank.zones.filter((z) => round.some((q) => q.zone === z.id)).map((z) => (
            <li key={z.id} className={zoneMap[z.id] >= 0.67 ? 'ok' : ''}><Icon name={zoneMap[z.id] >= 0.67 ? 'check' : 'info'} size={14} /> <strong>{z.name}</strong> <span className="muted">{zoneMap[z.id] >= 0.67 ? z.restored : z.problem}</span></li>
          ))}
        </ul>
        <div className="row" style={{ marginTop: 24 }}>
          <button className="btn btn--primary" onClick={onRestart}><Icon name="refresh" size={16} /> Play again</button>
          <button className="btn" onClick={exportResults}><Icon name="download" size={16} /> Export results (CSV)</button>
          <button className="btn btn--ghost" onClick={onSetup}>Change settings</button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Teacher
const TEMPLATES: Record<string, Partial<Question>> = {
  'multiple-choice': { type: 'multiple-choice', prompt: 'Question text…', options: ['Option A', 'Option B', 'Option C', 'Option D'], answer: 0, explanation: '' },
  complete: { type: 'complete', prompt: 'The sentence with a ___ gap.', accept: ['answer'], explanation: '' },
  match: { type: 'match', prompt: 'Match each term to its meaning.', pairs: [['term 1', 'meaning 1'], ['term 2', 'meaning 2'], ['term 3', 'meaning 3']] },
  vocabulary: { type: 'vocabulary', prompt: 'Which word means: …?', options: ['word 1', 'word 2', 'word 3', 'word 4'], answer: 0 },
  reading: { type: 'reading', passage: 'A short technical text…', prompt: 'Question about the text?', options: ['A', 'B', 'C', 'D'], answer: 0 },
  solution: { type: 'solution', prompt: 'Describe the problem. What is the best solution?', options: ['A', 'B', 'C', 'D'], answer: 0 },
  arrange: { type: 'arrange', prompt: 'Put the words in the correct order.', words: ['the', 'words', 'in', 'order'], answer: 'the words in order' },
};

function Teacher({ bank, defaultBank, edited, onSave, onReset, onClose }: { bank: Bank; defaultBank: Bank; edited: boolean; onSave: (b: Bank) => void; onReset: () => void; onClose: () => void }) {
  const [zoneF, setZoneF] = useState('');
  const [editing, setEditing] = useState<{ index: number; text: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const list = bank.questions.map((q, i) => ({ q, i })).filter(({ q }) => !zoneF || q.zone === zoneF);
  const stats = useMemo(() => bank.zones.map((z) => ({ z, n: bank.questions.filter((q) => q.zone === z.id).length })), [bank]);

  const commit = (questions: Question[]) => {
    try { const b = validateBank({ ...bank, questions }); onSave(b); setErr(null); return true; } catch (e) { setErr((e as Error).message); return false; }
  };
  const saveEdit = () => {
    if (!editing) return;
    let q: Question;
    try { q = JSON.parse(editing.text); } catch { setErr('This is not valid JSON. Check commas and quotation marks.'); return; }
    const qs = [...bank.questions];
    if (editing.index === -1) qs.push(q); else qs[editing.index] = q;
    if (commit(qs)) setEditing(null);
  };
  const add = (type: string) => {
    const zone = zoneF || bank.zones[0].id;
    const id = `${zone.slice(0, 2)}-${Date.now().toString(36)}`;
    setEditing({ index: -1, text: JSON.stringify({ id, zone, level: 1, ...TEMPLATES[type] }, null, 2) });
    setErr(null);
  };
  const importFile = async (f: File) => {
    try { const b = validateBank(JSON.parse(await f.text())); onSave(b); setErr(null); } catch (e) { setErr(`Import failed: ${(e as Error).message}`); }
  };

  return (
    <div className="container m13-teacher">
      <div className="m13-teacher__head">
        <div>
          <span className="eyebrow">Teacher mode</span>
          <h2>Question manager</h2>
          <p className="muted measure">Edit, add or remove tasks. Changes are validated and saved on this device; export the bank to share it or to upload it permanently from the admin panel. The architecture supports any number of questions (the game needs at least one per district).</p>
        </div>
        <div className="row">
          <button className="btn btn--sm" onClick={() => downloadJson('smart-city-question-bank.json', bank)}><Icon name="download" size={16} /> Export JSON</button>
          <button className="btn btn--sm" onClick={() => fileRef.current?.click()}><Icon name="upload" size={16} /> Import JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
          {edited && <button className="btn btn--sm btn--ghost" onClick={() => confirm('Discard local changes and restore the default bank?') && onReset()}>Reset to default ({defaultBank.questions.length})</button>}
          <button className="btn btn--sm btn--primary" onClick={onClose}>Done</button>
        </div>
      </div>
      {err && <p className="sv-err" role="alert">{err}</p>}
      <div className="m13-teacher__stats">
        <button className={!zoneF ? 'is-on' : ''} onClick={() => setZoneF('')}>All <span className="mono">{bank.questions.length}</span></button>
        {stats.map(({ z, n }) => <button key={z.id} className={zoneF === z.id ? 'is-on' : ''} onClick={() => setZoneF(z.id)}>{z.name} <span className="mono">{n}</span></button>)}
      </div>
      <div className="m13-teacher__add">
        <span className="label">Add task</span>
        {Object.keys(TEMPLATES).map((t) => <button key={t} className="chip-btn" onClick={() => add(t)}><Icon name="plus" size={12} /> {TASK_LABEL[t as keyof typeof TASK_LABEL]}</button>)}
      </div>
      {editing && (
        <div className="m13-editor frame frame--pad">
          <span className="label">{editing.index === -1 ? 'New task' : `Editing ${bank.questions[editing.index].id}`} · JSON</span>
          <textarea className="textarea" rows={14} value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} spellCheck={false} />
          <div className="row"><button className="btn btn--primary btn--sm" onClick={saveEdit}>Validate &amp; save</button><button className="btn btn--sm btn--ghost" onClick={() => { setEditing(null); setErr(null); }}>Cancel</button></div>
        </div>
      )}
      <div className="table-wrap">
        <table className="table m13-qtable">
          <thead><tr><th>ID</th><th>District</th><th>Type</th><th>Level</th><th>Prompt</th><th /></tr></thead>
          <tbody>
            {list.map(({ q, i }) => (
              <tr key={q.id}>
                <td className="mono">{q.id}</td>
                <td>{bank.zones.find((z) => z.id === q.zone)?.name}</td>
                <td>{TASK_LABEL[q.type]}</td>
                <td className="mono">{q.level}</td>
                <td>{q.prompt}</td>
                <td className="m13-qtable__act">
                  <button className="btn btn--icon btn--ghost" aria-label={`Edit ${q.id}`} onClick={() => { setEditing({ index: i, text: JSON.stringify(q, null, 2) }); setErr(null); }}><Icon name="edit" size={16} /></button>
                  <button className="btn btn--icon btn--ghost" aria-label={`Delete ${q.id}`} onClick={() => confirm(`Delete ${q.id}?`) && commit(bank.questions.filter((_, j) => j !== i))}><Icon name="trash" size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export type { Zone };
