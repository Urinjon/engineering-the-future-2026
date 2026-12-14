import { useState } from 'react';
import type { ModuleProps } from '../../app/App';
import { completion, useContent } from '../../lib/content';
import { href } from '../../lib/router';
import { ModuleShell } from '../../components/ModuleShell';
import { ContentErrorView, Loading, StatusChip } from '../../components/Chrome';
import { ExhibitArt } from '../../components/ExhibitArt';
import { Icon } from '../../components/Icon';

interface Chapter { id: string; title: string; status: 'in-preparation' | 'ready'; text: string; guide: string[]; }
interface Data { status: string; note: string; issue: string; chapters: Chapter[]; }
const validate = (d: unknown): Data => {
  const x = d as Data;
  if (!Array.isArray(x?.chapters) || !x.chapters.length) throw new Error('m14-journey.json: chapters[] missing');
  return x;
};

export default function Journey({ portfolio, module }: ModuleProps) {
  const { data, error, loading } = useContent<Data>('m14-journey.json', validate);
  const [open, setOpen] = useState<string>('began');
  const ready = data?.chapters.filter((c) => c.status === 'ready' && c.text).length ?? 0;

  return (
    <ModuleShell portfolio={portfolio} module={module} heroArt={<div className="hero-art-box"><ExhibitArt number="14" /></div>}>
      {loading && <Loading label="Opening the journal" />}
      {error && <ContentErrorView message={error} />}
      {data && (
        <div className="journal">
          <header className="container journal__mast">
            <span className="journal__issue mono">{data.issue}</span>
            <h2 className="journal__name">The Learning Journey</h2>
            <span className="journal__by">by {portfolio.student.fullName}</span>
            <div className="journal__rule" />
          </header>

          <section className="container journal__timeline" aria-label="The semester in eight projects">
            <span className="eyebrow">The semester in eight projects</span>
            <ol className="jt">
              {portfolio.modules.map((m) => {
                const c = completion(m);
                return (
                  <li key={m.id} className="jt__item">
                    <a href={href(`/projects/${m.slug}`)} className="jt__link">
                      <span className="jt__dot" style={{ ['--fill' as string]: `${(c.done / c.total) * 100}%` }} />
                      <span className="jt__num mono">{m.number}</span>
                      <span className="jt__title">{m.title}</span>
                      <span className="jt__task muted">{m.academicTask}</span>
                      <StatusChip status={m.status} />
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="container journal__body">
            <nav className="journal__toc" aria-label="Chapters">
              <span className="label">Chapters · {ready}/{data.chapters.length} written</span>
              <ol>
                {data.chapters.map((c, i) => (
                  <li key={c.id}><button className={open === c.id ? 'is-on' : ''} onClick={() => setOpen(c.id)}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{c.title}</button></li>
                ))}
              </ol>
            </nav>
            <div className="journal__pages">
              <div className="notice" style={{ marginBottom: 32 }}><Icon name="info" /><div><strong>Essay in preparation.</strong> {data.note}</div></div>
              {data.chapters.filter((c) => c.id === open).map((c) => {
                const n = data.chapters.indexOf(c) + 1;
                return (
                  <article key={c.id} className="journal__chapter">
                    <span className="journal__chnum">Chapter {String(n).padStart(2, '0')}</span>
                    <h3 className="journal__chtitle">{c.title}</h3>
                    {c.text ? (
                      <div className="journal__text">{c.text.split(/\n\n+/).map((p, i) => <p key={i} className={i === 0 ? 'dropcap' : ''}>{p}</p>)}</div>
                    ) : (
                      <div className="journal__placeholder">
                        <span className="status status--prep">Content in preparation</span>
                        <p className="muted">This chapter will cover:</p>
                        <ul>{c.guide.map((g) => <li key={g}>{g}</li>)}</ul>
                      </div>
                    )}
                    <div className="journal__pager">
                      {n > 1 && <button className="btn btn--sm btn--ghost" onClick={() => setOpen(data.chapters[n - 2].id)}><Icon name="arrow-left" size={14} /> {data.chapters[n - 2].title}</button>}
                      <span />
                      {n < data.chapters.length && <button className="btn btn--sm btn--ghost" onClick={() => setOpen(data.chapters[n].id)}>{data.chapters[n].title} <Icon name="arrow-right" size={14} /></button>}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </ModuleShell>
  );
}
