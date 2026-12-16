import { useState, type ReactNode } from 'react';
import { href, navigate } from '../lib/router';
import { completion, type DownloadItem, type ModuleMeta, type Portfolio } from '../lib/content';
import { useDocumentTitle, useFullscreen, useKey } from '../lib/hooks';
import { Icon } from './Icon';
import { StatusChip } from './Chrome';
import { ExhibitCover } from './ExhibitCover';

export type Generators = Record<string, () => void>;

export function DownloadList({ items, generators = {} }: { items: DownloadItem[]; generators?: Generators }) {
  return (
    <ul className="dl-list">
      {items.map((d) => {
        const gen = d.generated ? generators[d.generated] : undefined;
        const available = d.status === 'available' && (d.file || gen);
        return (
          <li key={d.id} className={`dl-item${available ? '' : ' is-pending'}`}>
            <span className="dl-item__fmt mono">{d.format}</span>
            <span className="dl-item__body">
              <span className="dl-item__title">{d.title}</span>
              {d.note && <span className="dl-item__note">{d.note}</span>}
            </span>
            {available ? (
              d.file ? (
                <a className="btn btn--sm" href={`./${d.file}`} download>
                  <Icon name="download" size={16} /> Download
                </a>
              ) : (
                <button className="btn btn--sm" onClick={gen}>
                  <Icon name={d.format === 'SVG' ? 'download' : 'printer'} size={16} /> {d.format === 'SVG' ? 'Export' : 'Open print layout'}
                </button>
              )
            ) : (
              <span className="status status--prep">In preparation</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface Props {
  portfolio: Portfolio;
  module: ModuleMeta;
  children: ReactNode;
  generators?: Generators;
  /** Rendered in the hero band next to the title (module-specific hero art). */
  heroArt?: ReactNode;
  accent?: 'cyan' | 'amber';
}

export function ModuleShell({ portfolio, module: m, children, generators, heroArt, accent = 'cyan' }: Props) {
  useDocumentTitle(`${m.number} · ${m.title}`);
  const idx = portfolio.modules.findIndex((x) => x.id === m.id);
  const prev = portfolio.modules[idx - 1];
  const next = portfolio.modules[idx + 1];
  const fs = useFullscreen<HTMLDivElement>();
  const [drawer, setDrawer] = useState<'downloads' | 'status' | null>(null);
  const { done, total } = completion(m);
  const refs = portfolio.references.filter((r) => m.references.includes(r.id));

  useKey((e) => {
    if (e.altKey && e.key === 'ArrowRight' && next) navigate(`/projects/${next.slug}`);
    if (e.altKey && e.key === 'ArrowLeft' && prev) navigate(`/projects/${prev.slug}`);
    if (e.key === 'Escape') setDrawer(null);
  }, [prev, next]);

  return (
    <div ref={fs.ref} className={`module module--${m.slug} module--accent-${accent}${fs.active ? ' is-fullscreen' : ''}`}>
      <div className="module-bar">
        <div className="module-bar__inner">
          <a href={href('/exhibition')} className="btn btn--ghost btn--sm module-bar__back">
            <Icon name="grid" size={16} /> <span>Back to Exhibition</span>
          </a>
          <div className="module-bar__where" aria-label="Current module">
            <span className="mono cyan">M{m.number}</span>
            <span className="module-bar__progress" aria-hidden="true">
              {portfolio.modules.map((x) => (
                <a key={x.id} href={href(`/projects/${x.slug}`)} className={x.id === m.id ? 'is-current' : ''} title={`${x.number} · ${x.title}`} />
              ))}
            </span>
            <span className="mono muted">{idx + 1} / {portfolio.modules.length}</span>
          </div>
          <div className="module-bar__actions">
            <button className="btn btn--ghost btn--sm" onClick={() => setDrawer('downloads')}>
              <Icon name="download" size={16} /> <span>Download Materials</span>
            </button>
            {fs.supported && (
              <button className="btn btn--ghost btn--sm" onClick={fs.toggle} aria-pressed={fs.active}>
                <Icon name={fs.active ? 'minimize' : 'maximize'} size={16} /> <span>{fs.active ? 'Exit fullscreen' : 'Fullscreen'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="module-hero grid-bg--fine">
        <div className="container module-hero__grid">
          <div className="module-hero__text">
            <div className="row" style={{ marginBottom: 20 }}>
              <span className="eyebrow">Exhibit {m.number} · {m.exhibit}</span>
              <StatusChip status={m.status} />
            </div>
            <h1 className="module-hero__title">{m.title}</h1>
            <p className="module-hero__subtitle">{m.subtitle}</p>
            <p className="lead">{m.summary}</p>
            <dl className="module-hero__meta">
              <div><dt className="label">Academic task</dt><dd>{m.academicTask}</dd></div>
              <div><dt className="label">Objective</dt><dd>{m.academicObjective}</dd></div>
              <div>
                <dt className="label">Build status</dt>
                <dd>
                  <button className="link-btn" onClick={() => setDrawer('status')}>
                    {done} of {total} items complete <Icon name="arrow-right" size={14} />
                  </button>
                </dd>
              </div>
            </dl>
          </div>
          <div className="module-hero__art" aria-hidden="true" data-custom={heroArt ? 'yes' : undefined}><ExhibitCover number={m.number} kind={m.exhibit} /></div>
        </div>
      </section>

      <div className="module-body">{children}</div>

      {refs.length > 0 && (
        <section className="container section--tight module-refs">
          <span className="eyebrow">Sources</span>
          <ol className="ref-list">
            {refs.map((r) => (
              <li key={r.id}>
                <span>{r.publisher}. </span>
                {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> : <span>{r.title}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <nav className="pager container" aria-label="Project navigation">
        {prev ? (
          <a href={href(`/projects/${prev.slug}`)} className="pager__link">
            <span className="label"><Icon name="arrow-left" size={14} /> Previous Project</span>
            <span className="pager__title"><span className="mono cyan">{prev.number}</span> {prev.title}</span>
          </a>
        ) : <span />}
        <a href={href('/exhibition')} className="pager__center">
          <Icon name="grid" size={18} />
          <span className="label">Back to Exhibition</span>
        </a>
        {next ? (
          <a href={href(`/projects/${next.slug}`)} className="pager__link pager__link--next">
            <span className="label">Next Project <Icon name="arrow-right" size={14} /></span>
            <span className="pager__title"><span className="mono cyan">{next.number}</span> {next.title}</span>
          </a>
        ) : <span />}
      </nav>

      {drawer && (
        <>
          <div className="scrim" onClick={() => setDrawer(null)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={drawer === 'downloads' ? 'Download materials' : 'Build status'}>
            <div className="drawer__head">
              <span className="eyebrow">M{m.number} · {drawer === 'downloads' ? 'Download Materials' : 'Build status'}</span>
              <button className="btn btn--icon btn--ghost" onClick={() => setDrawer(null)} aria-label="Close"><Icon name="x" /></button>
            </div>
            <div className="drawer__body">
              {drawer === 'downloads' ? (
                <>
                  <h3>Materials</h3>
                  <p className="muted">Only files that exist can be downloaded. Items marked “In preparation” are waiting for approved content.</p>
                  <DownloadList items={m.downloads} generators={generators} />
                </>
              ) : (
                <>
                  <h3>{done} of {total} complete</h3>
                  <p className="muted">An honest checklist of what is built and what is still waiting for content or events.</p>
                  <ul className="checklist">
                    {m.checklist.map((c) => (
                      <li key={c.label} className={c.done ? 'is-done' : ''}>
                        <span className="checklist__box">{c.done && <Icon name="check" size={14} />}</span>
                        {c.label}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
