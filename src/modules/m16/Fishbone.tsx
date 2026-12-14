import { useEffect, useRef, useState, type Ref } from 'react';
import type { ModuleProps } from '../../app/App';
import { useContent } from '../../lib/content';
import { useRoute } from '../../lib/router';
import { downloadSvgElement, printWithPage } from '../../lib/files';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { PrintSheet } from '../../components/PrintSheet';
import { ExhibitArt } from '../../components/ExhibitArt';
import { Icon } from '../../components/Icon';

interface Cause { cause: string; detail: string; solution: string; solutionDetail: string; }
interface Category { id: string; name: string; side: 'top' | 'bottom'; causes: Cause[]; }
interface Data { status: string; problem: string; innovation: string; note: string; categories: Category[]; comparison: { aspect: string; traditional: string; smart: string }[]; }
const validate = (d: unknown): Data => {
  const x = d as Data;
  if (!x?.problem || !Array.isArray(x.categories) || x.categories.length < 2) throw new Error('m16-fishbone.json: problem or categories missing');
  return x;
};

/** Ishikawa diagram: causes on the bones, the effect (problem) at the head. Solutions are never drawn on the bones. */
export function FishboneSvg({ data, active, onSelect, print, svgRef }: { data: Data; active?: string | null; onSelect?: (id: string) => void; print?: boolean; svgRef?: Ref<SVGSVGElement> }) {
  const W = 1400, H = 720, spineY = 360, headX = 1110;
  const top = data.categories.filter((c) => c.side === 'top');
  const bottom = data.categories.filter((c) => c.side === 'bottom');
  const boneX = (i: number, n: number) => 180 + ((i + 0.5) * (headX - 220)) / n;
  const ink = print ? '#0B1628' : '#F5F8FC';
  const bone = print ? '#0B1628' : '#00C8EF';
  const sub = print ? '#334155' : '#94A3B8';
  const hi = '#FFB547';
  const wrap = (t: string, n: number) => { const out: string[] = []; let l = ''; t.split(' ').forEach((w) => { if ((l + ' ' + w).trim().length > n) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); }); if (l) out.push(l); return out; };

  const renderBone = (c: Category, i: number, n: number, dir: -1 | 1) => {
    const x = boneX(i, n);
    const endX = x - 150, endY = spineY + dir * 290;
    const on = active === c.id;
    const col = on ? hi : bone;
    return (
      <g key={c.id} className={onSelect ? 'fb-bone' : undefined} tabIndex={onSelect ? 0 : undefined} role={onSelect ? 'button' : undefined}
        aria-pressed={onSelect ? on : undefined} aria-label={onSelect ? `${c.name}: ${c.causes.length} causes` : undefined}
        onClick={() => onSelect?.(c.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect?.(c.id))}>
        <line x1={x} y1={spineY} x2={endX} y2={endY} stroke={col} strokeWidth={on ? 3.5 : 2.5} />
        <rect x={endX - 90} y={dir < 0 ? endY - 44 : endY + 8} width="180" height="36" fill={on ? hi : print ? '#fff' : '#0B1628'} stroke={col} strokeWidth="1.5" />
        <text x={endX} y={dir < 0 ? endY - 20 : endY + 32} textAnchor="middle" fill={on ? '#050B14' : ink} fontSize="17" fontWeight="700" fontFamily="Inter, sans-serif">{c.name}</text>
        {c.causes.map((cs, k) => {
          const t = (k + 1) / (c.causes.length + 1);
          const px = x + (endX - x) * t, py = spineY + (endY - spineY) * t;
          const lines = wrap(cs.cause, 26);
          return (
            <g key={k}>
              <line x1={px} y1={py} x2={px + 150} y2={py} stroke={col} strokeWidth="1.2" opacity={0.85} />
              <circle cx={px} cy={py} r="3" fill={col} />
              {lines.map((ln, j) => (
                <text key={j} x={px + 8} y={dir < 0 ? py - 6 - (lines.length - 1 - j) * 14 : py + 16 + j * 14} fill={sub} fontSize="12" fontFamily="Inter, sans-serif">{ln}</text>
              ))}
            </g>
          );
        })}
      </g>
    );
  };

  const problemLines = wrap(data.problem, 22);
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="fishbone" role={onSelect ? 'group' : 'img'} aria-label={`Fishbone diagram. Problem: ${data.problem}`} xmlns="http://www.w3.org/2000/svg">
      {print && <rect width={W} height={H} fill="#fff" />}
      <line x1="90" y1={spineY} x2={headX} y2={spineY} stroke={bone} strokeWidth="5" />
      <path d={`M70 ${spineY - 40}L110 ${spineY}L70 ${spineY + 40}`} fill="none" stroke={bone} strokeWidth="3" />
      {top.map((c, i) => renderBone(c, i, top.length, -1))}
      {bottom.map((c, i) => renderBone(c, i, bottom.length, 1))}
      <path d={`M${headX} ${spineY - 110}L${W - 30} ${spineY - 110}L${W - 30} ${spineY + 110}L${headX} ${spineY + 110}Z`} fill={print ? '#fff' : '#0B1628'} stroke={hi} strokeWidth="3" />
      <text x={headX + 20} y={spineY - 76} fill={hi} fontSize="13" fontFamily="DejaVu Sans Mono, monospace" letterSpacing="2">PROBLEM (EFFECT)</text>
      {problemLines.map((ln, i) => (
        <text key={i} x={headX + 20} y={spineY - 38 + i * 28} fill={ink} fontSize="22" fontWeight="700" fontFamily="Inter, sans-serif">{ln}</text>
      ))}
    </svg>
  );
}

export default function Fishbone({ portfolio, module }: ModuleProps) {
  const { data, error, loading } = useContent<Data>('m16-fishbone.json', validate);
  const [active, setActive] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const route = useRoute();
  const exportSvg = () => svgRef.current && downloadSvgElement(svgRef.current, 'smart-homes-fishbone.svg');
  const printA3 = () => printWithPage('A3 landscape', 'print-a3');
  useEffect(() => {
    if (!data) return;
    const a = route.query.get('action');
    if (a === 'export-svg') setTimeout(exportSvg, 400);
    if (a === 'print-a3') setTimeout(printA3, 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, route.query]);
  const cat = data?.categories.find((c) => c.id === active);

  return (
    <ModuleShell portfolio={portfolio} module={module} accent="amber" generators={{ 'fishbone-svg': exportSvg, 'fishbone-a3': printA3 }} heroArt={<div className="hero-art-box"><ExhibitArt number="16" /></div>}>
      {loading && <Loading label="Drawing the diagram" />}
      {error && <ContentErrorView message={error} />}
      {data && (
        <>
          <section className="container section--tight">
            <div className="fb-toolbar">
              <div>
                <span className="eyebrow eyebrow--amber">Ishikawa analysis</span>
                <p className="muted measure" style={{ marginTop: 10 }}>{data.note}</p>
              </div>
              <div className="row">
                <button className="btn btn--sm" onClick={exportSvg}><Icon name="download" size={16} /> Export SVG</button>
                <button className="btn btn--sm" onClick={printA3}><Icon name="printer" size={16} /> Print A3 / PDF</button>
              </div>
            </div>
            <div className="fb-stage frame">
              <FishboneSvg data={data} active={active} onSelect={(id) => setActive(active === id ? null : id)} svgRef={svgRef} />
            </div>
            <div className="fb-legend mono"><span><i className="fb-sw fb-sw--bone" /> Cause category</span><span><i className="fb-sw fb-sw--head" /> Problem (effect)</span><span>Select a category to see causes and matching innovations</span></div>
            <div className="fb-cats">
              {data.categories.map((c) => <button key={c.id} className={`chip-btn${active === c.id ? ' is-on' : ''}`} onClick={() => setActive(active === c.id ? null : c.id)}>{c.name} <span className="mono muted">{c.causes.length}</span></button>)}
            </div>
          </section>

          {cat && (
            <section className="container section--tight fb-detail" aria-live="polite">
              <div className="fb-detail__head">
                <h3>{cat.name}</h3>
                <button className="btn btn--sm btn--ghost" onClick={() => setActive(null)}><Icon name="x" size={14} /> Close</button>
              </div>
              <div className="fb-pairs">
                <div className="fb-pairs__colhead label">Root cause</div><div /><div className="fb-pairs__colhead label">Technical innovation</div>
                {cat.causes.map((c) => (
                  <div key={c.cause} className="fb-pair">
                    <details className="fb-cause" open>
                      <summary>{c.cause}</summary>
                      <p className="muted">{c.detail}</p>
                    </details>
                    <span className="fb-arrow"><Icon name="arrow-right" size={20} /></span>
                    <details className="fb-sol" open>
                      <summary>{c.solution}</summary>
                      <p className="muted">{c.solutionDetail}</p>
                    </details>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="container section--tight">
            <span className="eyebrow eyebrow--amber">Problem–solution comparison</span>
            <h2>Traditional home vs smart home</h2>
            <div className="table-wrap">
              <table className="table fb-compare">
                <thead><tr><th>Aspect</th><th>Traditional home (problem)</th><th>Smart home (innovation)</th></tr></thead>
                <tbody>{data.comparison.map((r) => <tr key={r.aspect}><td><strong>{r.aspect}</strong></td><td className="muted">{r.traditional}</td><td>{r.smart}</td></tr>)}</tbody>
              </table>
            </div>
          </section>

          <PrintSheet kind="print-a3" className="fb-print">
            <h1>Smart Homes: Solving Real-Life Problems</h1>
            <p className="fb-print__sub">Fishbone (Ishikawa) diagram · Engineering the Future 2026 · Exhibit 16 · {portfolio.student.fullName}</p>
            <FishboneSvg data={data} print />
            <div className="fb-print__cols">
              {data.categories.map((c) => (
                <div key={c.id}><h3>{c.name}</h3><ul>{c.causes.map((x) => <li key={x.cause}><strong>{x.cause}</strong> → {x.solution}</li>)}</ul></div>
              ))}
            </div>
          </PrintSheet>
        </>
      )}
    </ModuleShell>
  );
}
