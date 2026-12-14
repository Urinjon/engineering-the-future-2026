import { useEffect, useRef, useState } from 'react';
import type { ModuleProps } from '../../app/App';
import { useContent } from '../../lib/content';
import { useRoute } from '../../lib/router';
import { printWithPage } from '../../lib/files';
import { useKey } from '../../lib/hooks';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { PrintSheet } from '../../components/PrintSheet';
import { ExhibitArt } from '../../components/ExhibitArt';
import { Icon } from '../../components/Icon';
import { InventionArt } from '../m09/InventionArt';

interface Milestone { id: string; year: number; title: string; icon: string; dependsOn: string[]; who: string; what: string; when: string; where: string; why: string; how: string; refs: string[]; }
interface Era { id: string; name: string; from: number; to: number; }
interface Data { status: string; note: string; eras: Era[]; milestones: Milestone[]; }
const KIPLING = ['who', 'what', 'when', 'where', 'why', 'how'] as const;
const validate = (d: unknown): Data => {
  const x = d as Data;
  if (!Array.isArray(x?.milestones) || !x.milestones.length) throw new Error('m15-timeline.json: milestones[] missing');
  x.milestones.forEach((m, i) => KIPLING.forEach((k) => { if (!m[k]) throw new Error(`m15-timeline.json: milestones[${i}] (${m.id}) is missing the Kipling answer "${k}"`); }));
  return x;
};
const ICON_MAP: Record<string, string> = { telegraph: 'telegraph', telephone: 'telephone', bulb: 'bulb', transistor: 'transistor', cpu: 'cpu', network: 'internet', web: 'web' };

const Y0 = 1840, Y1 = 1995;
const BASE_W = 2400; // px per full range at zoom 1

export default function Timeline({ portfolio, module }: ModuleProps) {
  const { data, error, loading } = useContent<Data>('m15-timeline.json', validate);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(0);
  const [sel, setSel] = useState<string>('telegraph');
  const [showLinks, setShowLinks] = useState(true);
  const view = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; pan: number; moved: boolean } | null>(null);
  const route = useRoute();
  const printA2 = () => printWithPage('A2 landscape', 'print-a2');
  useEffect(() => { if (data && route.query.get('action') === 'print-a2') setTimeout(printA2, 600); }, [data, route.query]);

  const width = BASE_W * zoom;
  const xOf = (year: number) => 60 + ((year - Y0) / (Y1 - Y0)) * (width - 120);
  const clampPan = (p: number) => {
    const vw = view.current?.clientWidth ?? 1000;
    return Math.min(0, Math.max(vw - width, p));
  };
  const focusYear = (year: number) => { const vw = view.current?.clientWidth ?? 1000; setPan(clampPan(vw / 2 - xOf(year))); };
  /** Zoom to a level and centre a given year in one step (avoids stale width after the zoom changes). */
  const zoomTo = (z: number, year: number) => {
    const vw = view.current?.clientWidth ?? 1000;
    const nw = BASE_W * z;
    const nx = 60 + ((year - Y0) / (Y1 - Y0)) * (nw - 120);
    setZoom(z);
    setPan(Math.min(0, Math.max(vw - nw, vw / 2 - nx)));
  };
  const setZoomAround = (z: number, cx?: number) => {
    const nz = Math.min(4, Math.max(0.45, z));
    const vw = view.current?.clientWidth ?? 1000;
    const anchor = cx ?? vw / 2;
    const yearAt = Y0 + ((anchor - pan - 60) / (width - 120)) * (Y1 - Y0);
    const nw = BASE_W * nz;
    const nx = 60 + ((yearAt - Y0) / (Y1 - Y0)) * (nw - 120);
    setZoom(nz);
    setPan(Math.min(0, Math.max(vw - nw, anchor - nx)));
  };

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { setPan((p) => clampPan(p - e.deltaX)); e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) { e.preventDefault(); setZoomAround(zoom * (e.deltaY < 0 ? 1.15 : 0.87), e.clientX - el.getBoundingClientRect().left); }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const ms = data ? [...data.milestones].sort((a, b) => a.year - b.year) : [];
  const idx = ms.findIndex((m) => m.id === sel);
  useKey((e) => {
    if (!ms.length) return;
    if (e.key === 'ArrowRight' && idx < ms.length - 1) { setSel(ms[idx + 1].id); focusYear(ms[idx + 1].year); }
    if (e.key === 'ArrowLeft' && idx > 0) { setSel(ms[idx - 1].id); focusYear(ms[idx - 1].year); }
    if (e.key === '+' || e.key === '=') setZoomAround(zoom * 1.25);
    if (e.key === '-') setZoomAround(zoom * 0.8);
  }, [idx, ms.length, zoom, pan]);

  const m = ms[idx] ?? ms[0];
  const H = 430, axisY = 250;
  const ticks: number[] = [];
  const step = zoom >= 2.2 ? 5 : zoom >= 1.1 ? 10 : 20;
  for (let y = Math.ceil(Y0 / step) * step; y <= Y1; y += step) ticks.push(y);
  const pos = new Map(ms.map((x, i) => [x.id, { x: xOf(x.year), up: i % 2 === 0 }]));

  return (
    <ModuleShell portfolio={portfolio} module={module} generators={{ 'timeline-a2': printA2 }} heroArt={<div className="hero-art-box"><ExhibitArt number="15" /></div>}>
      {loading && <Loading label="Loading the timeline" />}
      {error && <ContentErrorView message={error} />}
      {data && m && (
        <>
          <section className="container section--tight">
            <div className="notice notice--cyan"><Icon name="info" /><div><strong>Kipling method.</strong> Every milestone answers six questions: Who? What? When? Where? Why? How? {data.note}</div></div>
            <div className="tl-toolbar">
              <div className="tl-eras" role="group" aria-label="Historical periods">
                {data.eras.map((e) => (
                  <button key={e.id} className="chip-btn" onClick={() => zoomTo(1.6, (e.from + e.to) / 2)}>{e.name} <span className="mono muted">{e.from}–{e.to}</span></button>
                ))}
              </div>
              <div className="row">
                <button className="btn btn--icon btn--ghost" onClick={() => setZoomAround(zoom * 0.8)} aria-label="Zoom out"><Icon name="zoom-out" /></button>
                <span className="mono tl-zoom">{Math.round(zoom * 100)}%</span>
                <button className="btn btn--icon btn--ghost" onClick={() => setZoomAround(zoom * 1.25)} aria-label="Zoom in"><Icon name="zoom-in" /></button>
                <button className="btn btn--sm btn--ghost" onClick={() => { setZoom(0.45); setPan(0); }}>Fit all</button>
                <label className="tl-toggle"><input type="checkbox" checked={showLinks} onChange={(e) => setShowLinks(e.target.checked)} /> Dependencies</label>
                <button className="btn btn--sm" onClick={printA2}><Icon name="printer" size={16} /> A2 infographic</button>
              </div>
            </div>
          </section>

          <div
            ref={view}
            className="tl-view"
            onPointerDown={(e) => { drag.current = { x: e.clientX, pan, moved: false }; }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const dx = e.clientX - drag.current.x;
              if (!drag.current.moved && Math.abs(dx) > 4) { drag.current.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
              if (drag.current.moved) setPan(clampPan(drag.current.pan + dx));
            }}
            onPointerUp={() => { setTimeout(() => (drag.current = null), 0); }}
            aria-label="Timeline. Drag to move, use the zoom buttons or Ctrl + scroll to zoom, arrow keys to step between milestones."
          >
            <svg width={width} height={H} style={{ transform: `translateX(${pan}px)` }} className="tl-svg">
              {data.eras.map((e, i) => (
                <g key={e.id}>
                  <rect x={xOf(e.from)} y={20} width={xOf(e.to) - xOf(e.from)} height={H - 40} className={`tl-era tl-era--${i % 2}`} />
                  <text x={xOf(e.from) + 12} y={42} className="tl-era__t">{e.name.toUpperCase()}</text>
                </g>
              ))}
              <line x1={20} x2={width - 20} y1={axisY} y2={axisY} className="tl-axis" />
              {ticks.map((t) => (
                <g key={t}><line x1={xOf(t)} x2={xOf(t)} y1={axisY - 6} y2={axisY + 6} className="tl-tick" /><text x={xOf(t)} y={axisY + 24} textAnchor="middle" className="tl-tick__t">{t}</text></g>
              ))}
              {showLinks && ms.flatMap((x) => x.dependsOn.map((d) => {
                const a = pos.get(d), b = pos.get(x.id);
                if (!a || !b) return null;
                const on = sel === x.id || sel === d;
                const mid = (a.x + b.x) / 2, lift = Math.min(160, Math.abs(b.x - a.x) * 0.35);
                return <path key={`${d}-${x.id}`} d={`M${a.x} ${axisY} Q${mid} ${axisY + lift + 40} ${b.x} ${axisY}`} className={`tl-dep${on ? ' is-on' : ''}`} />;
              }))}
              {ms.map((x) => {
                const p = pos.get(x.id)!;
                const on = x.id === sel;
                const cy = p.up ? axisY - 120 : axisY - 60;
                return (
                  <g key={x.id} className={`tl-ms${on ? ' is-on' : ''}`} tabIndex={0} role="button" aria-pressed={on} aria-label={`${x.year}: ${x.title}`}
                    onClick={() => { if (!drag.current?.moved) setSel(x.id); }} onKeyDown={(e) => e.key === 'Enter' && setSel(x.id)}>
                    <rect x={p.x - 60} y={cy - 78} width="120" height={axisY - cy + 86} className="tl-hit" />
                    <line x1={p.x} x2={p.x} y1={cy + 34} y2={axisY} className="tl-stem" />
                    <rect x={p.x - 7} y={axisY - 7} width="14" height="14" className="tl-node" />
                    <rect x={p.x - 34} y={cy - 34} width="68" height="68" className="tl-ico-bg" />
                    {ICON_MAP[x.icon] ? <g transform={`translate(${p.x - 30} ${cy - 30})`}><InventionArt id={ICON_MAP[x.icon]} size={60} /></g> : <GlyphFallback x={p.x} y={cy} kind={x.icon} />}
                    <text x={p.x} y={cy - 46} textAnchor="middle" className="tl-ms__y">{x.year}</text>
                    <text x={p.x} y={cy - 62} textAnchor="middle" className="tl-ms__t">{x.title}</text>
                  </g>
                );
              })}
            </svg>
          </div>

          <section className="container tl-detail" aria-live="polite">
            <div className="tl-detail__head">
              <div>
                <span className="eyebrow">{m.year} · Milestone {idx + 1} of {ms.length}</span>
                <h2>{m.title}</h2>
              </div>
              <div className="row">
                <button className="btn btn--icon" disabled={idx <= 0} onClick={() => { setSel(ms[idx - 1].id); focusYear(ms[idx - 1].year); }} aria-label="Previous milestone"><Icon name="chevron-left" /></button>
                <button className="btn btn--icon" disabled={idx >= ms.length - 1} onClick={() => { setSel(ms[idx + 1].id); focusYear(ms[idx + 1].year); }} aria-label="Next milestone"><Icon name="chevron-right" /></button>
              </div>
            </div>
            <div className="kipling">
              {KIPLING.map((k) => (
                <div key={k} className="kipling__cell">
                  <span className="kipling__q">{k[0].toUpperCase() + k.slice(1)}?</span>
                  <p>{m[k]}</p>
                </div>
              ))}
            </div>
            <div className="tl-deps">
              {m.dependsOn.length > 0 && <span><span className="label">Built on</span> {m.dependsOn.map((d) => <button key={d} className="chip-btn" onClick={() => setSel(d)}>{ms.find((x) => x.id === d)?.title}</button>)}</span>}
              {ms.some((x) => x.dependsOn.includes(m.id)) && <span><span className="label">Made possible</span> {ms.filter((x) => x.dependsOn.includes(m.id)).map((x) => <button key={x.id} className="chip-btn" onClick={() => setSel(x.id)}>{x.title}</button>)}</span>}
            </div>
            <p className="m09-src mono">Source: {m.refs.map((r) => portfolio.references.find((x) => x.id === r)?.publisher ?? r).join('; ')}</p>
          </section>

          <PrintSheet kind="print-a2" className="tl-print">
            <header className="tl-print__head">
              <h1>Technologies That Changed Life</h1>
              <p>The Timeline of Human Progress · Kipling method: Who? What? When? Where? Why? How? · Engineering the Future 2026 · {portfolio.student.fullName}</p>
            </header>
            <div className="tl-print__axis">{ms.map((x) => <span key={x.id} style={{ left: `${((x.year - Y0) / (Y1 - Y0)) * 100}%` }}><b>{x.year}</b>{x.title}</span>)}</div>
            <div className="tl-print__grid">
              {ms.map((x) => (
                <article key={x.id}>
                  <h2><span>{x.year}</span> {x.title}</h2>
                  <dl>{KIPLING.map((k) => <div key={k}><dt>{k.toUpperCase()}</dt><dd>{x[k]}</dd></div>)}</dl>
                  {x.dependsOn.length > 0 && <p className="tl-print__dep">Built on: {x.dependsOn.map((d) => ms.find((y) => y.id === d)?.title).join(', ')}</p>}
                </article>
              ))}
            </div>
            <footer className="tl-print__src">Sources: {[...new Set(ms.flatMap((x) => x.refs))].map((r) => portfolio.references.find((y) => y.id === r)?.publisher).join(' · ')}</footer>
          </PrintSheet>
        </>
      )}
    </ModuleShell>
  );
}

// Glyphs for milestones that have no museum illustration
function GlyphFallback({ x, y, kind }: { x: number; y: number; kind: string }) {
  const s = { fill: 'none', stroke: '#F5F8FC', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'plane') return <g transform={`translate(${x - 26} ${y - 26})`}><path d="M4 30h44M14 22h26M14 38h26M14 22v16M40 22v16M48 30l4-6v12z" {...s} /><path d="M2 30h4" {...s} stroke="#FFB547" /></g>;
  if (kind === 'satellite') return <g transform={`translate(${x - 26} ${y - 26})`}><circle cx="26" cy="26" r="9" {...s} /><path d="M33 19l14-14M35 23l16-6M33 33l14 14M35 29l16 6" {...s} stroke="#00C8EF" /></g>;
  if (kind === 'phone') return <g transform={`translate(${x - 26} ${y - 26})`}><rect x="17" y="10" width="18" height="38" {...s} /><path d="M22 4v6M21 18h10M21 24h10M21 30h10" {...s} /><path d="M40 10a10 10 0 010 14" {...s} stroke="#FFB547" /></g>;
  return <rect x={x - 6} y={y - 6} width="12" height="12" fill="#00C8EF" />;
}
