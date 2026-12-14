import { href } from '../lib/router';
import { completion, usePortfolio } from '../lib/content';
import { useDocumentTitle } from '../lib/hooks';
import { ContentErrorView, Loading, StatusChip } from '../components/Chrome';
import { Icon } from '../components/Icon';

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('');
}

export default function About() {
  useDocumentTitle('Student Profile');
  const { data, error, loading } = usePortfolio();
  if (loading) return <Loading />;
  if (error || !data) return <ContentErrorView message={error ?? ''} />;
  const s = data.student;
  const rows: [string, string][] = [
    ['Full Name', s.fullName], ['University', s.university], ['Faculty', s.faculty], ['Field of Study', s.field],
    ['Group', s.group], ['Academic Year', s.academicYear], ['Course', s.course], ['Subject', s.subject], ['Portfolio', s.portfolio],
  ];
  const [first, ...rest] = s.fullName.split(/\s+/);

  return (
    <div className="about">
      <section className="container about__grid">
        <div className="about__id">
          <div className="id-card frame">
            {s.photo ? (
              <img src={s.photo} alt={`Portrait of ${s.fullName}`} className="id-card__photo" />
            ) : (
              <div className="id-card__photo id-card__photo--empty" role="img" aria-label="Portrait not yet provided">
                <span className="id-card__initials">{initials(s.fullName)}</span>
                <span className="label">Portrait to be provided</span>
              </div>
            )}
            <div className="id-card__band mono">
              <span>ETF-2026</span><span>GROUP {s.group}</span>
            </div>
          </div>
        </div>
        <div className="about__main">
          <span className="eyebrow">Student Profile</span>
          <h1 className="about__name">{first}<br /><span className="muted">{rest.join(' ')}</span></h1>
          <p className="lead">{s.course} student of {s.field} at the Faculty of {s.faculty}, {s.university}. Author of the portfolio <em>{s.portfolio}</em> for the {s.subject} course.</p>
          <dl className="spec">
            {rows.map(([k, v]) => (
              <div key={k} className="spec__row"><dt className="label">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container section--tight">
        <span className="eyebrow">Academic load</span>
        <div className="load">
          <div className="load__figure"><span className="display-num">{data.stats.hours}</span><span className="label">academic hours</span></div>
          <div className="load__figure"><span className="display-num">{data.stats.projects}</span><span className="label">independent works</span></div>
          <div className="load__list">
            {data.modules.map((m) => {
              const c = completion(m);
              return (
                <a key={m.id} href={href(`/projects/${m.slug}`)} className="load__row">
                  <span className="mono cyan">{m.number}</span>
                  <span className="load__title">{m.title}<span className="muted"> — {m.academicTask}</span></span>
                  <span className="mono muted">{c.done}/{c.total}</span>
                  <StatusChip status={m.status} />
                </a>
              );
            })}
          </div>
        </div>
        <p className="muted" style={{ marginTop: 24, fontSize: 'var(--fs-small)' }}>
          <Icon name="info" size={14} /> Status figures count build items only. They are not grades and do not claim work that has not been done.
        </p>
      </section>
    </div>
  );
}
