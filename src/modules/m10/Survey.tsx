import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ModuleProps } from '../../app/App';
import { fetchJson } from '../../lib/content';
import { load, save } from '../../lib/storage';
import { downloadBlob, downloadCsv, printWithPage } from '../../lib/files';
import { encodeQr, qrPath } from '../../lib/qr';
import { answeredCount, countOptions, crossTab, demonstrationData, scaleMean, validateConfig, type ResponseRow, type SurveyConfig } from '../../lib/survey';
import { toast, useOnline } from '../../lib/hooks';
import { ModuleShell, type Generators } from '../../components/ModuleShell';
import { BarChart, DonutChart, StackedChart } from '../../components/Charts';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { Icon } from '../../components/Icon';
import { SurveyForm } from './SurveyForm';
import { PrintSheet } from '../../components/PrintSheet';

type Tab = 'dashboard' | 'respond' | 'share' | 'evidence';
interface Results { responses: ResponseRow[]; testCount: number; generatedAt: string; }
interface Evidence { url: string; caption: string; type: 'image' | 'video'; addedAt: string; }
type Conn = 'live' | 'cached' | 'unavailable';

const CACHE_KEY = 'surveyResultsCache';

export default function Survey({ portfolio, module }: ModuleProps) {
  const [config, setConfig] = useState<SurveyConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [results, setResults] = useState<Results | null>(null);
  const [conn, setConn] = useState<Conn>('live');
  const [demo, setDemo] = useState(false);
  const [evidence, setEvidence] = useState<Evidence[] | null>(null);
  const online = useOnline();

  const loadAll = useCallback(async () => {
    try {
      const r = await fetch('./api/survey', { cache: 'no-store' });
      if (!r.ok) throw new Error();
      setConfig(validateConfig(await r.json()));
    } catch {
      fetchJson('m10-survey.json', validateConfig).then(setConfig).catch((e: Error) => setError(e.message));
    }
    try {
      const r = await fetch('./api/survey/results', { cache: 'no-store' });
      if (!r.ok) throw new Error();
      const d = (await r.json()) as Results;
      setResults(d); setConn('live');
      save(CACHE_KEY, d);
    } catch {
      const cached = load<Results | null>(CACHE_KEY, null);
      setResults(cached); setConn(cached ? 'cached' : 'unavailable');
    }
    fetch('./api/survey/evidence').then((r) => (r.ok ? r.json() : [])).then(setEvidence).catch(() => setEvidence(null));
  }, []);
  useEffect(() => { loadAll(); }, [loadAll, online]);

  const realRows = results?.responses ?? [];
  const rows = useMemo(() => (demo && config ? demonstrationData(config) : realRows), [demo, config, realRows]);

  const generators: Generators = {};
  return (
    <ModuleShell portfolio={portfolio} module={module} generators={generators} heroArt={<SurveyHeroArt />}>
      {error && <ContentErrorView message={error} />}
      {!config && !error && <Loading label="Loading survey" />}
      {config && (
        <>
          <section className="container section--tight sv-top">
            <div className="sv-statusbar">
              <span className={`status ${config.status === 'open' ? 'status--ready' : config.status === 'draft' ? 'status--prep' : 'status--concept'}`}>Survey {config.status}</span>
              <span className="sv-stat"><span className="mono">{realRows.length}</span> real responses</span>
              {results && results.testCount > 0 && <span className="sv-stat muted"><span className="mono">{results.testCount}</span> test responses (not counted)</span>}
              <span className={`sv-conn sv-conn--${conn}`}>
                <Icon name={conn === 'live' ? 'check' : 'wifi-off'} size={14} />
                {conn === 'live' ? 'Connected to survey server' : conn === 'cached' ? `Server unreachable — showing results cached ${new Date(results!.generatedAt).toLocaleString('en-GB')}` : 'Survey server unreachable — results need the server (see README)'}
              </span>
              <button className="btn btn--ghost btn--sm" onClick={() => { loadAll(); toast('Results refreshed'); }}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
            <div className="tabs" role="tablist">
              {([['dashboard', 'Results dashboard'], ['respond', 'Take the survey'], ['share', 'QR code & sharing'], ['evidence', 'Evidence']] as [Tab, string][]).map(([t, l]) => (
                <button key={t} role="tab" className="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{l}</button>
              ))}
            </div>
          </section>

          {tab === 'dashboard' && <Dashboard config={config} rows={rows} demo={demo} setDemo={setDemo} realCount={realRows.length} />}
          {tab === 'respond' && (
            <section className="container section--tight sv-respond">
              <div>
                <span className="eyebrow">Questionnaire</span>
                <h2>{config.title}</h2>
                <p className="muted measure">{config.intro}</p>
              </div>
              <SurveyForm config={config} source="web" />
            </section>
          )}
          {tab === 'share' && <Share />}
          {tab === 'evidence' && <EvidenceView items={evidence} />}
        </>
      )}
    </ModuleShell>
  );
}

function SurveyHeroArt() {
  return (
    <svg viewBox="0 0 400 400" className="sv-hero" aria-hidden="true">
      <circle cx="200" cy="200" r="150" fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth="40" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="#00C8EF" strokeWidth="40" strokeDasharray="420 1000" transform="rotate(-90 200 200)" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="#FFB547" strokeWidth="40" strokeDasharray="200 1000" strokeDashoffset="-424" transform="rotate(-90 200 200)" />
      <text x="200" y="196" textAnchor="middle" fill="#F5F8FC" fontSize="44" fontFamily="Inter Display, sans-serif" fontWeight="700">?</text>
      <text x="200" y="230" textAnchor="middle" fill="#94A3B8" fontSize="13" fontFamily="ETF Mono, monospace" letterSpacing="2">USING · USED</text>
    </svg>
  );
}

function Dashboard({ config, rows, demo, setDemo, realCount }: { config: SurveyConfig; rows: ResponseRow[]; demo: boolean; setDemo: (v: boolean) => void; realCount: number }) {
  const filterQs = config.questions.filter((q) => config.filters.includes(q.id) && q.type === 'single');
  const chartQs = config.questions.filter((q) => q.type !== 'text');
  const textQs = config.questions.filter((q) => q.type === 'text');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [source, setSource] = useState('all');
  const [qid, setQid] = useState(chartQs.find((q) => !config.filters.includes(q.id))?.id ?? chartQs[0].id);
  const [groupId, setGroupId] = useState(filterQs[0]?.id ?? '');
  const [valueId, setValueId] = useState(config.questions.find((q) => q.id === 'split')?.id ?? chartQs[chartQs.length - 1].id);

  const filtered = rows.filter((r) => Object.entries(filters).every(([k, v]) => !v || r.answers[k] === v) && (source === 'all' || r.source === source));
  const q = chartQs.find((x) => x.id === qid) ?? chartQs[0];
  const counts = countOptions(q, filtered);
  const base = answeredCount(q, filtered);
  const groupQ = filterQs.find((x) => x.id === groupId);
  const valueQ = chartQs.find((x) => x.id === valueId);
  const tab = groupQ && valueQ ? crossTab(filtered, groupQ, valueQ) : null;
  const label = demo ? 'DEMONSTRATION DATA' : 'Real responses';

  const exportCsv = () => {
    const header = ['submitted_at', 'source', ...config.questions.map((x) => x.id)];
    const lab = (qq: (typeof config.questions)[number], v: unknown) => {
      if (!qq.options) return v as string;
      const f = (id: string) => qq.options!.find((o) => o.id === id)?.label ?? id;
      return Array.isArray(v) ? v.map(f).join('; ') : v == null ? '' : f(v as string);
    };
    downloadCsv(`internet-survey-${demo ? 'DEMONSTRATION-DATA' : 'responses'}-${new Date().toISOString().slice(0, 10)}.csv`,
      [header, ...filtered.map((r) => [r.createdAt, r.source ?? '', ...config.questions.map((x) => lab(x, r.answers[x.id]))])]);
  };

  if (!demo && realCount === 0) {
    return (
      <section className="container section--tight">
        <div className="sv-empty frame frame--pad">
          <span className="eyebrow eyebrow--amber">No real responses yet</span>
          <h3>The dashboard is waiting for data.</h3>
          <p className="muted measure">Results appear here automatically as soon as students submit answers. Statistics are never invented: until real responses arrive, you can preview how the dashboard works with clearly labelled demonstration data.</p>
          <div className="row">
            <button className="btn btn--amber" onClick={() => setDemo(true)}><Icon name="eye" size={16} /> Preview with DEMONSTRATION DATA</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`container section--tight sv-dash${demo ? ' is-demo' : ''}`}>
      {demo && (
        <div className="sv-demo-banner" role="status">
          <span className="status status--demo">Demonstration data</span>
          <span>Generated sample of {rows.length} fictional responses to show how the dashboard works. These are <strong>not</strong> survey results.</span>
          <button className="btn btn--sm" onClick={() => setDemo(false)}>Show real responses ({realCount})</button>
        </div>
      )}
      <div className="sv-filters">
        {filterQs.map((fq) => (
          <label key={fq.id} className="field">
            <span>{fq.text.replace(/\?$/, '')}</span>
            <select className="select" value={filters[fq.id] ?? ''} onChange={(e) => setFilters({ ...filters, [fq.id]: e.target.value })}>
              <option value="">All</option>
              {fq.options!.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
        ))}
        <label className="field">
          <span>Response channel</span>
          <select className="select" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="all">All</option><option value="qr">QR code (phone)</option><option value="web">Website</option>
          </select>
        </label>
        <div className="sv-filters__actions">
          <button className="btn btn--sm" onClick={exportCsv}><Icon name="download" size={16} /> CSV</button>
          <button className="btn btn--sm" onClick={() => printWithPage('A4', 'print-report')}><Icon name="printer" size={16} /> PDF report</button>
        </div>
      </div>

      <div className="sv-kpis">
        <div className="sv-kpi"><span className="display-num">{filtered.length}</span><span className="label">{label} · after filters</span></div>
        {chartQs.filter((x) => !config.filters.includes(x.id) && x.type === 'single').slice(0, 2).map((kq) => {
          const c = countOptions(kq, filtered); const top = [...c].sort((a, b) => b.value - a.value)[0]; const n = answeredCount(kq, filtered);
          return <div key={kq.id} className="sv-kpi"><span className="sv-kpi__big">{n ? `${Math.round((top.value / n) * 100)}%` : '—'}</span><span className="sv-kpi__text">{n ? top.label : 'No data'}</span><span className="label">{kq.text}</span></div>;
        })}
        {chartQs.filter((x) => x.type === 'scale').slice(0, 1).map((sq) => (
          <div key={sq.id} className="sv-kpi"><span className="sv-kpi__big">{scaleMean(sq, filtered) ?? '—'}<span className="muted"> / {sq.max}</span></span><span className="sv-kpi__text">average</span><span className="label">{sq.text}</span></div>
        ))}
      </div>

      <div className="sv-panel">
        <div className="sv-panel__head">
          <label className="field" style={{ flex: 1 }}>
            <span>Question</span>
            <select className="select" value={qid} onChange={(e) => setQid(e.target.value)}>
              {chartQs.map((x) => <option key={x.id} value={x.id}>Q{config.questions.indexOf(x) + 1}. {x.text}</option>)}
            </select>
          </label>
          {demo && <span className="status status--demo">Demonstration data</span>}
        </div>
        <p className="muted sv-base">Base: {base} respondent(s) answered{q.type === 'multi' ? ' · multiple answers allowed, so percentages add up to more than 100%' : ''}.</p>
        <div className={`sv-charts${q.type === 'multi' ? ' sv-charts--single' : ''}`}>
          <BarChart data={counts} total={base} title={q.text} />
          {q.type !== 'multi' && <DonutChart data={counts} title={q.text} centerLabel="answers" />}
        </div>
      </div>

      {tab && filterQs.length > 0 && (
        <div className="sv-panel">
          <div className="sv-panel__head">
            <h4 style={{ margin: 0 }}>Comparison</h4>
            <label className="field"><span>Compare</span>
              <select className="select" value={valueId} onChange={(e) => setValueId(e.target.value)}>
                {chartQs.map((x) => <option key={x.id} value={x.id}>{x.text}</option>)}
              </select>
            </label>
            <label className="field"><span>By</span>
              <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                {filterQs.map((x) => <option key={x.id} value={x.id}>{x.text}</option>)}
              </select>
            </label>
          </div>
          <StackedChart groups={tab.groups} categories={tab.categories} title={`${valueQ!.text} by ${groupQ!.text}`} />
        </div>
      )}

      {textQs.map((tq) => {
        const texts = filtered.map((r) => r.answers[tq.id]).filter((v): v is string => typeof v === 'string' && v.length > 0);
        return (
          <div key={tq.id} className="sv-panel">
            <h4>{tq.text}</h4>
            {texts.length ? <ul className="sv-quotes">{texts.slice(0, 30).map((t, i) => <li key={i}>“{t}”</li>)}</ul> : <p className="muted">No written answers {demo ? '(demonstration data has no free-text answers)' : 'yet'}.</p>}
          </div>
        );
      })}

      {/* A4 report for printing / Save as PDF */}
      <PrintSheet kind="print-report" className="sv-report">
        <h1>Internet Survey — Report</h1>
        <p><strong>{config.title}</strong></p>
        <p>Engineering the Future 2026 · Exhibit 10 · Generated {new Date().toLocaleString('en-GB')}</p>
        <p><strong>Data:</strong> {demo ? 'DEMONSTRATION DATA — fictional sample, not survey results.' : `${filtered.length} real anonymous responses`}{Object.values(filters).some(Boolean) ? ' (filtered)' : ''}.</p>
        {chartQs.map((x, i) => {
          const c = countOptions(x, filtered); const n = answeredCount(x, filtered);
          return (
            <section key={x.id} className="sv-report__q">
              <h3>Q{i + 1}. {x.text}</h3>
              <table><tbody>{c.map((row) => (
                <tr key={row.label}><td>{row.label}</td><td className="num">{row.value}</td><td className="num">{n ? Math.round((row.value / n) * 1000) / 10 : 0}%</td><td className="barcell"><span style={{ width: `${n ? (row.value / n) * 100 : 0}%` }} /></td></tr>
              ))}</tbody></table>
              <p className="small">Base: {n}</p>
            </section>
          );
        })}
      </PrintSheet>
    </section>
  );
}

function Share() {
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const [base, setBase] = useState(() => load('surveyBaseUrl', `${location.origin}${location.pathname}`));
  const url = `${base.replace(/#.*$/, '')}#/survey?src=qr`;
  const qr = useMemo(() => { try { return encodeQr(url); } catch { return null; } }, [url]);
  const svg = qr ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${qr.size + 8} ${qr.size + 8}" shape-rendering="crispEdges"><rect x="-4" y="-4" width="${qr.size + 8}" height="${qr.size + 8}" fill="#fff"/><path d="${qrPath(qr)}" fill="#050B14"/></svg>` : '';
  return (
    <section className="container section--tight sv-share">
      <div className="sv-share__qr frame">
        {qr ? <div className="sv-share__code" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label={`QR code linking to ${url}`} /> : <p className="sv-err">The address is too long for a QR code.</p>}
        <span className="label">Scan to answer · anonymous · about 3 minutes</span>
      </div>
      <div>
        <span className="eyebrow">Mobile responses</span>
        <h2>Answer from any phone.</h2>
        <p className="muted measure">Students scan the code with the phone camera and answer on a page made for small screens. Responses go straight to the survey server and are counted automatically.</p>
        <label className="field" style={{ marginTop: 24 }}>
          <span>Public address of this platform</span>
          <input className="input mono" value={base} onChange={(e) => { setBase(e.target.value); save('surveyBaseUrl', e.target.value); }} />
        </label>
        {isLocal && <div className="notice" style={{ marginTop: 12 }}><Icon name="info" /><div><strong>Phones cannot open “localhost”.</strong> Replace it with this computer's network address (for example http://192.168.1.20:8080/) or with the hosting address after deployment.</div></div>}
        <p className="mono sv-share__url">{url}</p>
        <div className="row">
          <button className="btn" onClick={() => navigator.clipboard?.writeText(url).then(() => toast('Link copied'), () => toast('Copy not allowed here'))}><Icon name="link" size={16} /> Copy link</button>
          <button className="btn" disabled={!qr} onClick={() => downloadBlob('internet-survey-qr.svg', svg, 'image/svg+xml')}><Icon name="download" size={16} /> Download QR (SVG)</button>
          <a className="btn btn--ghost" href={`#/survey?src=qr`} target="_blank" rel="noopener">Open mobile page <Icon name="external" size={14} /></a>
        </div>
      </div>
    </section>
  );
}

function EvidenceView({ items }: { items: Evidence[] | null }) {
  return (
    <section className="container section--tight">
      <span className="eyebrow">Fieldwork evidence</span>
      <h2>Photo and video evidence</h2>
      {items === null && <p className="muted">Evidence is stored on the survey server, which is not reachable right now.</p>}
      {items && items.length === 0 && (
        <div className="sv-empty frame frame--pad">
          <h3>No evidence added yet.</h3>
          <p className="muted measure">Photos or short videos of the survey being carried out can be uploaded from the admin panel (Admin → Survey → Evidence). They will appear here with captions.</p>
        </div>
      )}
      {items && items.length > 0 && (
        <div className="sv-evidence">
          {items.map((e) => (
            <figure key={e.url}>
              {e.type === 'video' ? <video src={e.url} controls preload="metadata" /> : <img src={e.url} alt={e.caption || 'Survey evidence'} loading="lazy" />}
              {e.caption && <figcaption>{e.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
