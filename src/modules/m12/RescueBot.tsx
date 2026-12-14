import { useEffect, useState } from 'react';
import type { ModuleProps } from '../../app/App';
import { useContent } from '../../lib/content';
import { useRoute } from '../../lib/router';
import { printWithPage } from '../../lib/files';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading } from '../../components/Chrome';
import { PrintSheet } from '../../components/PrintSheet';
import { Icon } from '../../components/Icon';
import { ExhibitArt } from '../../components/ExhibitArt';
import { RobotViewer } from './RobotViewer';

interface Data {
  status: string; conceptNotice: string; name: string; model: string; tagline: string; pitch: string;
  parts: { id: string; name: string; group: string; text: string }[];
  subsystems: { id: string; title: string; icon: string; text: string }[];
  applications: { title: string; text: string }[];
  specs: { label: string; value: string }[];
  leaflet: {
    cover: { title: string; subtitle: string; line: string };
    intro: { title: string; text: string };
    how: { title: string; steps: string[] };
    back: { title: string; text: string; author: string };
  };
}
const validate = (d: unknown): Data => {
  const x = d as Data;
  if (!x?.parts?.length || !x.specs?.length || !x.leaflet) throw new Error('m12-rescuebot.json: parts, specs or leaflet missing');
  return x;
};

function ControlDiagram() {
  const B = ({ x, y, w, t, s, accent }: { x: number; y: number; w: number; t: string; s: string; accent?: boolean }) => (
    <g>
      <rect x={x} y={y} width={w} height="58" className={accent ? 'cd-box cd-box--accent' : 'cd-box'} />
      <text x={x + 12} y={y + 24} className="cd-t">{t}</text>
      <text x={x + 12} y={y + 43} className="cd-s">{s}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 860 300" className="control-diagram" role="img" aria-label="Control architecture: sensors feed the onboard computer, which drives motors and talks to the operator station over mesh radio.">
      <defs><marker id="cd-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="#00C8EF" /></marker></defs>
      <B x={20} y={20} w={180} t="LiDAR + cameras" s="map · vision · thermal" />
      <B x={20} y={120} w={180} t="Gas + audio sensors" s="air quality · voices" />
      <B x={20} y={220} w={180} t="IMU + odometry" s="position · tilt" />
      <B x={320} y={120} w={210} t="Onboard computer" s="sensor fusion · safety logic" accent />
      <B x={650} y={40} w={190} t="Track motors" s="differential drive" />
      <B x={650} y={200} w={190} t="Mesh radio" s="video · data · audio" />
      <path d="M200 49H260V149H318M200 149H318M200 249H260V149" className="cd-line" markerEnd="url(#cd-a)" />
      <path d="M530 135H590V69H648" className="cd-line" markerEnd="url(#cd-a)" />
      <path d="M530 165H590V229H648" className="cd-line" markerEnd="url(#cd-a)" />
      <path d="M745 258V285H60" className="cd-line cd-line--dash" />
      <text x="420" y="280" className="cd-s" textAnchor="middle">Operator tablet · commands and live feed</text>
      <text x="425" y="100" className="cd-s" textAnchor="middle">Link lost → stop and return along recorded path</text>
    </svg>
  );
}

export default function RescueBot({ portfolio, module }: ModuleProps) {
  const { data, error, loading } = useContent<Data>('m12-rescuebot.json', validate);
  const [sel, setSel] = useState<string | null>(null);
  const [side, setSide] = useState<'outside' | 'inside'>('outside');
  const route = useRoute();
  const printLeaflet = () => printWithPage('A4 landscape', 'print-leaflet');
  useEffect(() => {
    if (data && route.query.get('action') === 'print-leaflet') setTimeout(printLeaflet, 600);
  }, [data, route.query]);
  const part = data?.parts.find((p) => p.id === sel);

  return (
    <ModuleShell portfolio={portfolio} module={module} accent="amber" generators={{ 'rescuebot-leaflet': printLeaflet }} heroArt={<div className="hero-art-box"><ExhibitArt number="12" /></div>}>
      {loading && <Loading label="Powering up" />}
      {error && <ContentErrorView message={error} />}
      {data && (
        <>
          <section className="rb-launch">
            <div className="container rb-launch__grid">
              <div className="rb-launch__copy">
                <span className="status status--concept">Engineering concept · not a manufactured product</span>
                <h2 className="rb-launch__name">{data.name}<span className="mono amber"> {data.model}</span></h2>
                <p className="rb-launch__tag">{data.tagline}</p>
                <p className="lead">{data.pitch}</p>
                <div className="rb-part" aria-live="polite">
                  {part ? (
                    <>
                      <span className="label">{part.group}</span>
                      <h4>{part.name}</h4>
                      <p className="muted">{part.text}</p>
                      <button className="link-btn" onClick={() => setSel(null)}>Clear selection</button>
                    </>
                  ) : (
                    <p className="muted"><Icon name="info" size={14} /> Select a numbered point on the model to inspect a component.</p>
                  )}
                </div>
                <ol className="rb-partlist">
                  {data.parts.map((p, i) => (
                    <li key={p.id}><button className={sel === p.id ? 'is-on' : ''} onClick={() => setSel(sel === p.id ? null : p.id)}><span className="mono">{i + 1}</span>{p.name}</button></li>
                  ))}
                </ol>
              </div>
              <RobotViewer parts={data.parts} selected={sel} onSelect={setSel} />
            </div>
          </section>

          <section className="container section rb-subsystems">
            <span className="eyebrow eyebrow--amber">Subsystems</span>
            <h2>Four systems, one mission.</h2>
            <div className="rb-sys">
              {data.subsystems.map((s, i) => (
                <article key={s.id} className="rb-sys__item">
                  <span className="rb-sys__n mono">0{i + 1}</span>
                  <Icon name={s.icon} size={28} className="amber" />
                  <h3>{s.title}</h3>
                  <p className="muted">{s.text}</p>
                </article>
              ))}
            </div>
            <div className="rb-diagram frame frame--pad">
              <span className="label">Control architecture</span>
              <ControlDiagram />
            </div>
          </section>

          <section className="container section--tight rb-apps">
            <div>
              <span className="eyebrow eyebrow--amber">Applications</span>
              <h2>Where it goes first.</h2>
            </div>
            <ul className="rb-apps__list">
              {data.applications.map((a) => <li key={a.title}><h4>{a.title}</h4><p className="muted">{a.text}</p></li>)}
            </ul>
          </section>

          <section className="container section--tight">
            <span className="eyebrow eyebrow--amber">Technical characteristics</span>
            <h2>Specification</h2>
            <div className="notice" style={{ margin: '16px 0 24px' }}><Icon name="info" /><div>{data.conceptNotice}</div></div>
            <div className="table-wrap">
              <table className="table rb-specs">
                <thead><tr><th>Parameter</th><th>Value</th><th>Type</th></tr></thead>
                <tbody>{data.specs.map((s) => <tr key={s.label}><td>{s.label}</td><td>{s.value}</td><td><span className="status status--concept">Conceptual parameter</span></td></tr>)}</tbody>
              </table>
            </div>
          </section>

          <section className="container section rb-leaflet-sec">
            <div className="rb-leaflet-sec__head">
              <div>
                <span className="eyebrow eyebrow--amber">Academic deliverable</span>
                <h2>The leaflet</h2>
                <p className="muted measure">Two-sided A4 tri-fold. Print on both sides with “flip on short edge”, then fold the right panel in and the left panel over it.</p>
              </div>
              <div className="row">
                <div className="seg" role="group" aria-label="Leaflet side">
                  <button aria-pressed={side === 'outside'} onClick={() => setSide('outside')}>Outside</button>
                  <button aria-pressed={side === 'inside'} onClick={() => setSide('inside')}>Inside</button>
                </div>
                <button className="btn btn--amber" onClick={printLeaflet}><Icon name="printer" size={16} /> Print / Save as PDF</button>
              </div>
            </div>
            <div className="leaflet-preview"><Leaflet data={data} side={side} /></div>
          </section>

          <PrintSheet kind="print-leaflet" className="leaflet-print">
            <Leaflet data={data} side="outside" />
            <Leaflet data={data} side="inside" />
          </PrintSheet>
        </>
      )}
    </ModuleShell>
  );
}

function Leaflet({ data, side }: { data: Data; side: 'outside' | 'inside' }) {
  const L = data.leaflet;
  return (
    <div className={`leaflet leaflet--${side}`}>
      {side === 'outside' ? (
        <>
          <div className="lf-panel lf-panel--flap">
            <h3>Where RescueBot helps</h3>
            {data.applications.map((a) => <div key={a.title} className="lf-app"><strong>{a.title}</strong><p>{a.text}</p></div>)}
          </div>
          <div className="lf-panel lf-panel--back">
            <h3>{L.back.title}</h3>
            <table className="lf-specs"><tbody>{data.specs.slice(0, 6).map((s) => <tr key={s.label}><td>{s.label}</td><td>{s.value}</td></tr>)}</tbody></table>
            <p className="lf-small">All values are conceptual design targets.</p>
            <p className="lf-small">{L.back.text}</p>
            <p className="lf-author">{L.back.author}</p>
            <p className="lf-brand">ENGINEERING THE FUTURE · 2026</p>
          </div>
          <div className="lf-panel lf-panel--cover">
            <span className="lf-kicker">{L.cover.line}</span>
            <div className="lf-cover-art"><ExhibitArt number="12" /></div>
            <h1>{L.cover.title}</h1>
            <p className="lf-sub">{L.cover.subtitle}</p>
          </div>
        </>
      ) : (
        <>
          <div className="lf-panel">
            <h3>{L.intro.title}</h3>
            <p>{L.intro.text}</p>
            <div className="lf-quote">Find. Listen. Measure. Report.</div>
          </div>
          <div className="lf-panel">
            <h3>{L.how.title}</h3>
            <ol className="lf-steps">{L.how.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          <div className="lf-panel">
            <h3>What is on board</h3>
            <ul className="lf-parts">{data.parts.map((p) => <li key={p.id}><strong>{p.name}.</strong> {p.text.split('. ')[0]}.</li>)}</ul>
          </div>
        </>
      )}
    </div>
  );
}
