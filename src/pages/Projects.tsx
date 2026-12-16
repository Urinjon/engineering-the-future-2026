import { href } from '../lib/router';
import { completion, usePortfolio } from '../lib/content';
import { useDocumentTitle, useReveal } from '../lib/hooks';
import { ContentErrorView, Loading, StatusChip } from '../components/Chrome';
import { ExhibitCover } from '../components/ExhibitCover';
import { Icon } from '../components/Icon';

export default function Projects() {
  useDocumentTitle('Projects');
  const { data, error, loading } = usePortfolio();
  const ref = useReveal<HTMLDivElement>([data]);
  if (loading) return <Loading />;
  if (error || !data) return <ContentErrorView message={error ?? ''} />;
  const totalDone = data.modules.reduce((s, m) => s + completion(m).done, 0);
  const total = data.modules.reduce((s, m) => s + completion(m).total, 0);

  return (
    <div ref={ref} className="projects">
      <section className="container projects__head">
        <span className="eyebrow">Index of exhibits</span>
        <h1>Projects</h1>
        <div className="projects__summary">
          <p className="lead">Eight independent works for the English Language course, {data.stats.hours} academic hours in total. Each one is a separate exhibit with its own interaction model.</p>
          <div className="projects__tally">
            <span className="display-num">{totalDone}<span className="muted">/{total}</span></span>
            <span className="label">build items complete across all modules</span>
          </div>
        </div>
      </section>
      <ol className="container project-index">
        {data.modules.map((m) => {
          const c = completion(m);
          return (
            <li key={m.id} className="reveal">
              <a href={href(`/projects/${m.slug}`)} className="project-row">
                <span className="project-row__num">{m.number}</span>
                <span className="project-row__main">
                  <span className="project-row__title">{m.title}</span>
                  <span className="project-row__sub">{m.subtitle}</span>
                  <span className="project-row__task"><span className="label">Task</span> {m.academicTask}</span>
                </span>
                <span className="project-row__meta">
                  <span className="label">{m.exhibit}</span>
                  <StatusChip status={m.status} />
                  <span className="project-row__bar" aria-label={`${c.done} of ${c.total} complete`}>
                    {m.checklist.map((x, i) => <span key={i} className={x.done ? 'on' : ''} />)}
                  </span>
                </span>
                <span className="project-row__art" aria-hidden="true"><ExhibitCover number={m.number} compact /></span>
                <span className="project-row__go"><Icon name="arrow-right" size={22} /></span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
