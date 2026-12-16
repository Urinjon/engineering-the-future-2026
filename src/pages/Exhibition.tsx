import { useState } from 'react';
import { href } from '../lib/router';
import { completion, usePortfolio } from '../lib/content';
import { useDocumentTitle } from '../lib/hooks';
import { ContentErrorView, Loading, StatusChip } from '../components/Chrome';
import { ExhibitCover } from '../components/ExhibitCover';
import { Icon } from '../components/Icon';

// Floor-plan booth positions (SVG units, 1000 × 620 hall)
const BOOTHS: Record<string, { x: number; y: number; w: number; h: number }> = {
  '09': { x: 60, y: 70, w: 220, h: 150 },
  '10': { x: 300, y: 70, w: 160, h: 150 },
  '11': { x: 480, y: 70, w: 200, h: 150 },
  '12': { x: 700, y: 70, w: 240, h: 150 },
  '13': { x: 700, y: 400, w: 240, h: 150 },
  '14': { x: 500, y: 400, w: 180, h: 150 },
  '15': { x: 270, y: 400, w: 210, h: 150 },
  '16': { x: 60, y: 400, w: 190, h: 150 },
};

function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out.slice(0, 2);
}

export default function Exhibition() {
  useDocumentTitle('Exhibition');
  const { data, error, loading } = usePortfolio();
  const [active, setActive] = useState('09');
  if (loading) return <Loading />;
  if (error || !data) return <ContentErrorView message={error ?? ''} />;
  const m = data.modules.find((x) => x.number === active) ?? data.modules[0];
  const c = completion(m);

  return (
    <div className="exhibition">
      <section className="container exhibition__head">
        <span className="eyebrow">Exhibition floor</span>
        <h1>The Exhibition</h1>
        <p className="lead">Walk the hall. Each booth is one academic project built as its own exhibit. Select a booth to preview it, then enter.</p>
      </section>

      <section className="container exhibition__floor">
        <div className="floor frame">
          <svg viewBox="0 0 1000 620" className="floor__svg" role="group" aria-label="Exhibition floor plan">
            <defs>
              <pattern id="floor-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M20 0H0V20" fill="none" stroke="rgba(148,163,184,0.08)" />
              </pattern>
            </defs>
            <rect width="1000" height="620" fill="url(#floor-grid)" />
            {/* Walls and visitor route */}
            <path d="M30 30H970V590H560M440 590H30Z" fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth="2" />
            <text x="500" y="612" textAnchor="middle" className="floor__label">ENTRANCE</text>
            <path d="M500 590V300H170V240M500 300H830V240M500 300V380M170 300V380M830 300V380M390 300V380M600 300V380M380 300V240M580 300V240" fill="none" stroke="rgba(0,200,239,0.35)" strokeWidth="1.5" strokeDasharray="6 6" />
            <text x="520" y="318" className="floor__label">VISITOR ROUTE</text>
            {data.modules.map((x) => {
              const b = BOOTHS[x.number];
              if (!b) return null;
              const on = x.number === active;
              return (
                <g
                  key={x.id}
                  className={`booth${on ? ' is-active' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={on}
                  aria-label={`Exhibit ${x.number}: ${x.title}`}
                  onMouseEnter={() => setActive(x.number)}
                  onFocus={() => setActive(x.number)}
                  onClick={() => (on ? (window.location.hash = href(`/projects/${x.slug}`)) : setActive(x.number))}
                  onKeyDown={(e) => e.key === 'Enter' && (window.location.hash = href(`/projects/${x.slug}`))}
                >
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} className="booth__rect" />
                  <text x={b.x + 14} y={b.y + 28} className="booth__num">{x.number}</text>
                  <text x={b.x + 14} y={b.y + b.h - 52} className="booth__title">
                    {wrap(x.title, Math.floor(b.w / 9)).map((ln, k) => <tspan key={k} x={b.x + 14} dy={k ? 18 : 0}>{ln}</tspan>)}
                  </text>
                  <text x={b.x + 14} y={b.y + b.h - 16} className="booth__type">{x.exhibit.toUpperCase()}</text>
                </g>
              );
            })}
          </svg>
          <ul className="floor__mobile" aria-label="Exhibits">
            {data.modules.map((x) => (
              <li key={x.id}>
                <button className={x.number === active ? 'is-active' : ''} aria-pressed={x.number === active} onClick={() => setActive(x.number)}>
                  <span className="mono cyan">{x.number}</span> {x.title}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <aside className="floor-preview" aria-live="polite">
          <div className="floor-preview__art"><ExhibitCover number={m.number} kind={m.exhibit} /></div>
          <div className="row"><span className="eyebrow">Exhibit {m.number}</span><StatusChip status={m.status} /></div>
          <h2 className="floor-preview__title">{m.title}</h2>
          <p className="floor-preview__sub">{m.subtitle}</p>
          <p className="muted">{m.summary}</p>
          <div className="meter" aria-label={`${c.done} of ${c.total} build items complete`}>
            <span className="label">Build status · {c.done}/{c.total}</span>
            <span className="meter__track"><span className="meter__fill" style={{ width: `${(c.done / c.total) * 100}%` }} /></span>
          </div>
          <a href={href(`/projects/${m.slug}`)} className="btn btn--primary">Enter exhibit <Icon name="arrow-right" className="arrow" /></a>
        </aside>
      </section>

      <section className="container section--tight">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="eyebrow">For large screens</span>
          <a href={href('/expo')} className="btn"><Icon name="monitor" size={16} /> Start Exhibition Mode</a>
        </div>
      </section>
    </div>
  );
}
