import { useEffect, useMemo, useState } from 'react';
import type { ModuleProps } from '../../app/App';
import { useContent } from '../../lib/content';
import { useFullscreen, useKey } from '../../lib/hooks';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { Icon } from '../../components/Icon';
import { InventionArt } from './InventionArt';

interface Invention {
  id: string; year: number; date: string; title: string; where: string; who: string; era: string;
  history: string; principle: string; impact: string; before: string; after: string;
  connections: string[]; refs: string[];
}
interface Data { status: string; note: string; inventions: Invention[]; electronicsMap: { id: string; stage: string; role: string }[] }

function validate(d: unknown): Data {
  const x = d as Data;
  if (!Array.isArray(x?.inventions) || !x.inventions.length) throw new Error('m09-inventions.json: inventions[] missing');
  x.inventions.forEach((i, n) => {
    for (const k of ['id', 'title', 'date', 'history', 'principle', 'impact'] as const) if (!i[k]) throw new Error(`m09-inventions.json: inventions[${n}].${k} missing`);
  });
  return x;
}

type View = 'timeline' | 'connections' | 'electronics';
type Facet = 'history' | 'principle' | 'impact' | 'compare';

export default function Inventions({ portfolio, module }: ModuleProps) {
  const { data, error, loading } = useContent<Data>('m09-inventions.json', validate);
  const [view, setView] = useState<View>('timeline');
  const [selected, setSelected] = useState<string>('wheel');
  const [facet, setFacet] = useState<Facet>('history');
  const [present, setPresent] = useState(false);

  const sorted = useMemo(() => (data ? [...data.inventions].sort((a, b) => a.year - b.year) : []), [data]);
  const byId = useMemo(() => new Map(sorted.map((i) => [i.id, i])), [sorted]);
  const sel = byId.get(selected) ?? sorted[0];

  return (
    <ModuleShell portfolio={portfolio} module={module} heroArt={<div className="m09-hero"><InventionArt id="wheel" /><InventionArt id="ic" /></div>}>
      {loading && <Loading label="Opening the museum" />}
      {error && <ContentErrorView message={error} />}
      {data && sel && (
        <>
          <section className="container section--tight">
            <div className="notice"><Icon name="info" /><div><strong>Draft exhibit texts.</strong> {data.note}</div></div>
            <div className="m09-toolbar">
              <div className="tabs" role="tablist" aria-label="Museum views">
                {([['timeline', 'Timeline'], ['connections', 'Connections map'], ['electronics', 'Electronics evolution']] as [View, string][]).map(([v, l]) => (
                  <button key={v} role="tab" className="tab" aria-selected={view === v} onClick={() => setView(v)}>{l}</button>
                ))}
              </div>
              <button className="btn btn--amber" onClick={() => setPresent(true)}><Icon name="play" size={16} /> Presentation mode</button>
            </div>
          </section>

          {view === 'timeline' && (
            <section className="m09-timeline" aria-label="Timeline of inventions">
              <div className="m09-track">
                {sorted.map((inv, i) => (
                  <button
                    key={inv.id}
                    className={`m09-stop${inv.id === sel.id ? ' is-active' : ''}`}
                    onClick={() => { setSelected(inv.id); setFacet('history'); }}
                    aria-pressed={inv.id === sel.id}
                  >
                    <span className="m09-stop__era label">{i === 0 || sorted[i - 1].era !== inv.era ? inv.era : ' '}</span>
                    <span className="m09-stop__art"><InventionArt id={inv.id} /></span>
                    <span className="m09-stop__tick" />
                    <span className="m09-stop__date mono">{inv.date}</span>
                    <span className="m09-stop__title">{inv.title}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {view === 'connections' && <ConnectionsMap items={sorted} selected={sel.id} onSelect={(id) => setSelected(id)} />}
          {view === 'electronics' && <ElectronicsMap map={data.electronicsMap} byId={byId} onSelect={(id) => { setSelected(id); }} selected={sel.id} />}

          <section className="container m09-detail" aria-live="polite">
            <div className="m09-detail__art frame"><InventionArt id={sel.id} /></div>
            <div className="m09-detail__body">
              <span className="eyebrow">{sel.date} · {sel.where}</span>
              <h2>{sel.title}</h2>
              <p className="muted">{sel.who}</p>
              <div className="tabs" role="tablist" aria-label="Exhibit information">
                {([['history', 'History'], ['principle', 'How it works'], ['impact', 'Impact on life'], ['compare', 'Before & After']] as [Facet, string][]).map(([f, l]) => (
                  <button key={f} role="tab" className="tab" aria-selected={facet === f} onClick={() => setFacet(f)}>{l}</button>
                ))}
              </div>
              <div className="m09-facet">
                {facet === 'history' && <p>{sel.history}</p>}
                {facet === 'principle' && <p>{sel.principle}</p>}
                {facet === 'impact' && <p>{sel.impact}</p>}
                {facet === 'compare' && (
                  <div className="ba">
                    <div className="ba__col"><span className="label">Before</span><p>{sel.before}</p></div>
                    <div className="ba__arrow"><Icon name="arrow-right" size={28} /></div>
                    <div className="ba__col ba__col--after"><span className="label">After</span><p>{sel.after}</p></div>
                  </div>
                )}
              </div>
              {(sel.connections.length > 0 || sorted.some((o) => o.connections.includes(sel.id))) && (
                <div className="m09-links">
                  <span className="label">Connected technologies</span>
                  <div className="row">
                    {sorted.filter((o) => o.connections.includes(sel.id)).map((o) => (
                      <button key={o.id} className="chip-btn" onClick={() => setSelected(o.id)}><Icon name="arrow-left" size={12} /> {o.title}</button>
                    ))}
                    {sel.connections.map((id) => byId.get(id)).filter(Boolean).map((o) => (
                      <button key={o!.id} className="chip-btn" onClick={() => setSelected(o!.id)}>{o!.title} <Icon name="arrow-right" size={12} /></button>
                    ))}
                  </div>
                </div>
              )}
              <p className="m09-src mono">Source: {sel.refs.map((r) => portfolio.references.find((x) => x.id === r)?.publisher ?? r).join('; ')}</p>
            </div>
          </section>

          {present && <Presentation items={sorted} onClose={() => setPresent(false)} start={sorted.indexOf(sel)} />}
        </>
      )}
    </ModuleShell>
  );
}

function ConnectionsMap({ items, selected, onSelect }: { items: Invention[]; selected: string; onSelect: (id: string) => void }) {
  const W = 1200, H = 420;
  const lanes: Record<string, number> = { Ancient: 70, 'Early modern': 110, Industrial: 150, Electrical: 210, Electronic: 280, Digital: 350 };
  const pos = new Map(items.map((it, i) => [it.id, { x: 70 + (i * (W - 140)) / (items.length - 1), y: lanes[it.era] ?? 200 }]));
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover ?? selected;
  return (
    <section className="container m09-map" aria-label="Connections between inventions">
      <div className="frame m09-map__frame">
        <svg viewBox={`0 0 ${W} ${H}`} className="m09-map__svg">
          {Object.entries(lanes).map(([era, y]) => (
            <g key={era}><path d={`M20 ${y}H${W - 20}`} stroke="rgba(148,163,184,0.12)" /><text x="20" y={y - 8} className="m09-map__lane">{era.toUpperCase()}</text></g>
          ))}
          {items.flatMap((a) => a.connections.map((b) => {
            const p = pos.get(a.id), q = pos.get(b);
            if (!p || !q) return null;
            const on = focus === a.id || focus === b;
            const mx = (p.x + q.x) / 2;
            return <path key={`${a.id}-${b}`} d={`M${p.x} ${p.y} C${mx} ${p.y} ${mx} ${q.y} ${q.x} ${q.y}`} fill="none" stroke={on ? '#FFB547' : 'rgba(0,200,239,0.35)'} strokeWidth={on ? 2.2 : 1.2} markerEnd="url(#m09-arrow)" />;
          }))}
          <defs><marker id="m09-arrow" viewBox="0 0 10 10" refX="16" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#94A3B8" /></marker></defs>
          {items.map((it) => {
            const p = pos.get(it.id)!;
            const on = it.id === focus;
            return (
              <g key={it.id} className="m09-node" tabIndex={0} role="button" aria-label={it.title}
                onMouseEnter={() => setHover(it.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(it.id)} onBlur={() => setHover(null)}
                onClick={() => onSelect(it.id)} onKeyDown={(e) => e.key === 'Enter' && onSelect(it.id)}>
                <rect x={p.x - 9} y={p.y - 9} width="18" height="18" fill={on ? '#FFB547' : '#0B1628'} stroke={on ? '#FFB547' : '#00C8EF'} strokeWidth="2" />
                <text x={p.x} y={p.y + 30} textAnchor="middle" className="m09-node__t">{it.title.replace(/^The /, '')}</text>
                <text x={p.x} y={p.y + 44} textAnchor="middle" className="m09-node__d">{it.date}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="muted m09-map__hint">Arrows point from an invention to the technologies it made possible. Select a node to open its exhibit below.</p>
    </section>
  );
}

function ElectronicsMap({ map, byId, onSelect, selected }: { map: Data['electronicsMap']; byId: Map<string, Invention>; onSelect: (id: string) => void; selected: string }) {
  return (
    <section className="container m09-elec" aria-label="Evolution of electronics">
      <ol className="m09-elec__stack">
        {map.map((layer, i) => {
          const inv = byId.get(layer.id);
          if (!inv) return null;
          return (
            <li key={layer.id} style={{ ['--i' as string]: i }}>
              <button className={`m09-elec__layer${selected === inv.id ? ' is-active' : ''}`} onClick={() => onSelect(inv.id)}>
                <span className="m09-elec__lvl mono">L{String(i + 1).padStart(2, '0')}</span>
                <span className="m09-elec__stage">{layer.stage}</span>
                <span className="m09-elec__role muted">{layer.role}</span>
                <span className="m09-elec__inv"><span className="mono cyan">{inv.date}</span> {inv.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="muted m09-map__hint">Each layer is built on the one below it: from electric power to software that learns. Layers are ordered by dependency, not by date.</p>
    </section>
  );
}

function Presentation({ items, onClose, start }: { items: Invention[]; onClose: () => void; start: number }) {
  const [i, setI] = useState(start > 0 ? start + 1 : 0);
  const total = items.length + 1;
  const fs = useFullscreen<HTMLDivElement>();
  useEffect(() => { fs.toggle(); return () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useKey((e) => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); setI((v) => Math.min(total - 1, v + 1)); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') setI((v) => Math.max(0, v - 1));
    if (e.key === 'Escape') onClose();
  }, [total]);
  const it = i > 0 ? items[i - 1] : null;
  return (
    <div ref={fs.ref} className="present" role="dialog" aria-label="Presentation mode">
      <div className="present__slide" key={i}>
        {it ? (
          <div className="present__grid">
            <div className="present__art"><InventionArt id={it.id} /></div>
            <div>
              <span className="eyebrow">{it.date} · {it.where}</span>
              <h2 className="present__title">{it.title}</h2>
              <p className="present__who">{it.who}</p>
              <ul className="present__points">
                <li><span className="label">How it works</span>{it.principle}</li>
                <li><span className="label">Impact</span>{it.impact}</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="present__cover">
            <span className="eyebrow">Exhibit 09 · Popular Inventions</span>
            <h2 className="present__title">From the Wheel to<br />Artificial Intelligence</h2>
            <p className="present__who">Ismoilova Farangiza · Engineering the Future 2026</p>
          </div>
        )}
      </div>
      <div className="present__bar">
        <button className="btn btn--icon" onClick={() => setI((v) => Math.max(0, v - 1))} aria-label="Previous slide"><Icon name="chevron-left" /></button>
        <span className="mono">{String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
        <button className="btn btn--icon" onClick={() => setI((v) => Math.min(total - 1, v + 1))} aria-label="Next slide"><Icon name="chevron-right" /></button>
        <button className="btn btn--sm" onClick={onClose}><Icon name="x" size={16} /> Close</button>
      </div>
    </div>
  );
}
