import { useEffect, useState, type ReactElement } from 'react';
import type { ModuleProps } from '../../app/App';
import { useContent } from '../../lib/content';
import { load, save } from '../../lib/storage';
import { useFullscreen, useKey } from '../../lib/hooks';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { Icon } from '../../components/Icon';
import { ExhibitArt } from '../../components/ExhibitArt';

interface District { id: string; name: string; code: string; tagline: string; description: string; features: string[]; notes: string; }
interface Data { status: string; note: string; conference: { held: boolean; platform: string; date: string; recordingUrl: string }; districts: District[]; }

function validate(d: unknown): Data {
  const x = d as Data;
  if (!Array.isArray(x?.districts) || !x.districts.length) throw new Error('m11-university.json: districts[] missing');
  return x;
}

// ---------- Isometric campus (2.5D) ----------
const ISO = { ox: 457, oy: 70, sx: 34, sy: 17 };
const pt = (x: number, y: number, z = 0) => [ISO.ox + (x - y) * ISO.sx, ISO.oy + (x + y) * ISO.sy - z * 2.1] as const;
const poly = (pts: (readonly [number, number])[]) => pts.map((p) => p.join(',')).join(' ');

function Box({ x, y, w, d, h, tone = 'base' }: { x: number; y: number; w: number; d: number; h: number; tone?: 'base' | 'accent' | 'warm' }) {
  const top = [pt(x, y, h), pt(x + w, y, h), pt(x + w, y + d, h), pt(x, y + d, h)];
  const left = [pt(x, y + d, 0), pt(x, y + d, h), pt(x + w, y + d, h), pt(x + w, y + d, 0)];
  const right = [pt(x + w, y, 0), pt(x + w, y, h), pt(x + w, y + d, h), pt(x + w, y + d, 0)];
  return (
    <g className={`iso-box iso-box--${tone}`}>
      <polygon points={poly(left)} className="iso-l" />
      <polygon points={poly(right)} className="iso-r" />
      <polygon points={poly(top)} className="iso-t" />
    </g>
  );
}

const DISTRICT_ART: Record<string, { at: [number, number]; draw: () => ReactElement }> = {
  'ai-classrooms': { at: [1, 1], draw: () => (<><Box x={1} y={1} w={3} d={3} h={30} /><Box x={1.6} y={1.6} w={1.8} d={1.8} h={58} tone="accent" /><ellipse cx={pt(2.5, 2.5, 72)[0]} cy={pt(2.5, 2.5, 72)[1]} rx="56" ry="18" className="iso-ring" /></>) },
  'smart-labs': { at: [6, 1], draw: () => (<><Box x={6} y={1} w={4} d={2.5} h={18} /><Box x={6.4} y={1.3} w={1.2} d={1.2} h={30} tone="accent" /><Box x={8.2} y={1.3} w={1.2} d={1.2} h={26} tone="accent" /></>) },
  xr: { at: [11, 2], draw: () => (<><Box x={11} y={1.5} w={2.6} d={2.6} h={40} tone="warm" /><polygon points={poly([pt(11, 1.5, 40), pt(13.6, 1.5, 40), pt(13.6, 4.1, 40), pt(11, 4.1, 40)])} className="iso-grid" /></>) },
  autonomous: { at: [2, 6], draw: () => (<><path d={`M${pt(0.5, 5.5).join(' ')} L${pt(14, 5.5).join(' ')} L${pt(14, 7.2).join(' ')} L${pt(0.5, 7.2).join(' ')} Z`} className="iso-road" /><path d={`M${pt(0.5, 6.35).join(' ')} L${pt(14, 6.35).join(' ')}`} className="iso-lane" /><Box x={3} y={5.9} w={1} d={0.6} h={6} tone="accent" /><Box x={9.5} y={5.9} w={1} d={0.6} h={6} tone="warm" /></>) },
  personalised: { at: [1, 8], draw: () => (<>{[[1, 8], [2.6, 8.4], [1.4, 9.8], [3, 10]].map(([x, y], i) => <Box key={i} x={x} y={y} w={1.1} d={1.1} h={12 + i * 4} tone={i === 3 ? 'accent' : 'base'} />)}</>) },
  library: { at: [6, 8], draw: () => (<>{[0, 1, 2, 3].map((i) => <Box key={i} x={6 + i * 0.15} y={8 + i * 0.15} w={3.4 - i * 0.3} d={2.4 - i * 0.3} h={12 + i * 12} tone={i === 3 ? 'accent' : 'base'} />)}</>) },
  sustainable: { at: [11, 8.5], draw: () => (<>{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <polygon key={`${r}${c}`} points={poly([pt(11 + c, 8 + r * 0.9, 2), pt(11.8 + c, 8 + r * 0.9, 2), pt(11.8 + c, 8.6 + r * 0.9, 6), pt(11 + c, 8.6 + r * 0.9, 6)])} className="iso-solar" />))}
    <path d={`M${pt(13.4, 11.4).join(' ')} L${pt(13.4, 11.4, 60).join(' ')}`} className="iso-mast" />
    <g transform={`translate(${pt(13.4, 11.4, 60).join(' ')})`} className="iso-turbine"><path d="M0 0L0 -28M0 0L24 14M0 0L-24 14" /></g></>) },
};

function Campus({ districts, active, onSelect }: { districts: District[]; active: string; onSelect: (id: string) => void }) {
  return (
    <svg viewBox="0 -90 1000 640" className="campus" role="group" aria-label="Campus 2050 map">
      <polygon points={poly([pt(0, 0), pt(15, 0), pt(15, 12.5), pt(0, 12.5)])} className="iso-ground" />
      {Array.from({ length: 16 }, (_, i) => <path key={`gx${i}`} d={`M${pt(i, 0).join(' ')}L${pt(i, 12.5).join(' ')}`} className="iso-gridline" />)}
      {Array.from({ length: 13 }, (_, i) => <path key={`gy${i}`} d={`M${pt(0, i).join(' ')}L${pt(15, i).join(' ')}`} className="iso-gridline" />)}
      {districts.map((d) => {
        const art = DISTRICT_ART[d.id];
        if (!art) return null;
        const [lx, ly] = pt(art.at[0], art.at[1], 0);
        const on = d.id === active;
        return (
          <g key={d.id} className={`district${on ? ' is-active' : ''}`} tabIndex={0} role="button" aria-pressed={on} aria-label={d.name}
            onClick={() => onSelect(d.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(d.id))}>
            {art.draw()}
            <g className="district__pin" transform={`translate(${lx} ${ly - 24})`}>
              <rect x="-18" y="-12" width="36" height="20" />
              <text y="3" textAnchor="middle">{d.code}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export default function University({ portfolio, module }: ModuleProps) {
  const { data, error, loading } = useContent<Data>('m11-university.json', validate);
  const [active, setActive] = useState('ai-classrooms');
  const [present, setPresent] = useState(false);
  const d = data?.districts.find((x) => x.id === active) ?? data?.districts[0];

  return (
    <ModuleShell portfolio={portfolio} module={module} heroArt={<div className="hero-art-box"><ExhibitArt number="11" /></div>}>
      {loading && <Loading label="Building the campus" />}
      {error && <ContentErrorView message={error} />}
      {data && d && (
        <>
          <section className="container section--tight">
            <div className="notice notice--cyan"><Icon name="info" /><div><strong>Concept exhibit.</strong> {data.note}</div></div>
          </section>
          <section className="m11-stage">
            <div className="container m11-grid">
              <div className="m11-map frame">
                <Campus districts={data.districts} active={active} onSelect={setActive} />
                <span className="m11-map__hint mono">Select a district</span>
              </div>
              <aside className="m11-panel" aria-live="polite">
                <span className="eyebrow">{d.code} · District</span>
                <h2>{d.name}</h2>
                <p className="m11-panel__tag">{d.tagline}</p>
                <p className="muted">{d.description}</p>
                <ul className="m11-features">{d.features.map((f) => <li key={f}><Icon name="check" size={14} />{f}</li>)}</ul>
                <div className="m11-switch">
                  {data.districts.map((x) => <button key={x.id} className={x.id === active ? 'is-on' : ''} onClick={() => setActive(x.id)} aria-label={x.name}>{x.code}</button>)}
                </div>
              </aside>
            </div>
          </section>
          <Conference data={data} onPresent={() => setPresent(true)} />
          {present && <Presenter districts={data.districts} onClose={() => setPresent(false)} />}
        </>
      )}
    </ModuleShell>
  );
}

function Conference({ data, onPresent }: { data: Data; onPresent: () => void }) {
  const [link, setLink] = useState(() => load('m11MeetingLink', ''));
  const valid = /^https:\/\/([a-z0-9-]+\.)*(zoom\.us|meet\.google\.com|teams\.microsoft\.com|teams\.live\.com)\//i.test(link);
  const c = data.conference;
  return (
    <section className="container section m11-conf">
      <div>
        <span className="eyebrow eyebrow--amber">Academic task · Video conference</span>
        <h2>Present it live.</h2>
        <p className="muted measure">The presenter console shows one district per slide with a timer and speaker notes. Share this browser window in Zoom, Google Meet or Microsoft Teams.</p>
        <ol className="m11-steps">
          <li>Start or join the meeting from the link below.</li>
          <li>Open the presenter console and choose “Share screen → this window”.</li>
          <li>Use ← → to move between districts; press N to show or hide your notes.</li>
        </ol>
      </div>
      <div className="m11-conf__box frame frame--pad">
        <label className="field">
          <span>Meeting link (Zoom, Google Meet or Teams)</span>
          <input className="input mono" placeholder="https://meet.google.com/…" value={link} onChange={(e) => { setLink(e.target.value.trim()); save('m11MeetingLink', e.target.value.trim()); }} />
        </label>
        <div className="row" style={{ marginTop: 16 }}>
          <a className="btn" aria-disabled={!valid} href={valid ? link : undefined} target="_blank" rel="noopener noreferrer"><Icon name="video" size={16} /> Open meeting</a>
          <button className="btn btn--amber" onClick={onPresent}><Icon name="monitor" size={16} /> Presenter console</button>
        </div>
        {link && !valid && <p className="sv-err">Enter a Zoom, Google Meet or Teams address that starts with https://</p>}
        <div className="m11-conf__status">
          <span className="label">Conference session</span>
          {c.held ? (
            <p><span className="status status--ready">Held</span> {c.platform} · {c.date} {c.recordingUrl && <a href={c.recordingUrl} target="_blank" rel="noopener noreferrer">Recording</a>}</p>
          ) : (
            <p><span className="status status--prep">Not yet held</span> <span className="muted">This will be updated after the real session takes place.</span></p>
          )}
        </div>
      </div>
    </section>
  );
}

function Presenter({ districts, onClose }: { districts: District[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [notes, setNotes] = useState(true);
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(true);
  const fs = useFullscreen<HTMLDivElement>();
  const total = districts.length + 2;
  useEffect(() => { fs.toggle(); return () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!running) return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [running]);
  useKey((e) => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); setI((v) => Math.min(total - 1, v + 1)); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') setI((v) => Math.max(0, v - 1));
    if (e.key.toLowerCase() === 'n') setNotes((v) => !v);
    if (e.key === 'Escape') onClose();
  }, [total]);
  const d = i > 0 && i <= districts.length ? districts[i - 1] : null;
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0');
  return (
    <div ref={fs.ref} className="present m11-present" role="dialog" aria-label="Presenter console">
      <div className="present__slide" key={i}>
        {i === 0 && (
          <div className="present__cover">
            <span className="eyebrow">Exhibit 11 · Video conference presentation</span>
            <h2 className="present__title">University 2050:<br />The Future of Education</h2>
            <p className="present__who">Ismoilova Farangiza · Electronics and Instrumentation · TSTU</p>
          </div>
        )}
        {d && (
          <div className="present__grid">
            <div className="m11-present__code">{d.code}</div>
            <div>
              <span className="eyebrow">District {i} of {districts.length}</span>
              <h2 className="present__title">{d.name}</h2>
              <p className="present__who">{d.tagline}</p>
              <ul className="present__points">{d.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          </div>
        )}
        {i === total - 1 && (
          <div className="present__cover">
            <span className="eyebrow">Thank you</span>
            <h2 className="present__title">Questions?</h2>
            <p className="present__who">Engineering the Future 2026 · Explore. Create. Communicate.</p>
          </div>
        )}
      </div>
      {notes && d && <div className="m11-notes"><span className="label">Speaker notes</span><p>{d.notes}</p></div>}
      <div className="present__bar">
        <span className="mono m11-timer"><Icon name="timer" size={14} /> {mm}:{ss}</span>
        <button className="btn btn--sm btn--ghost" onClick={() => setRunning((r) => !r)}>{running ? 'Pause timer' : 'Resume timer'}</button>
        <button className="btn btn--icon" onClick={() => setI((v) => Math.max(0, v - 1))} aria-label="Previous slide"><Icon name="chevron-left" /></button>
        <span className="mono">{String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
        <button className="btn btn--icon" onClick={() => setI((v) => Math.min(total - 1, v + 1))} aria-label="Next slide"><Icon name="chevron-right" /></button>
        <button className="btn btn--sm btn--ghost" onClick={() => setNotes((n) => !n)}>{notes ? 'Hide notes' : 'Show notes'}</button>
        <button className="btn btn--sm" onClick={onClose}><Icon name="x" size={16} /> Close</button>
      </div>
    </div>
  );
}
