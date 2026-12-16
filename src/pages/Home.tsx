import { href } from '../lib/router';
import { usePortfolio } from '../lib/content';
import { useDocumentTitle, useReveal } from '../lib/hooks';
import { Icon } from '../components/Icon';
import { ExhibitCover } from '../components/ExhibitCover';
import { StatusChip } from '../components/Chrome';

const HALLS = [
  { n: 'I', title: 'International Technology Exhibition', text: 'Each academic project is staged as an exhibit with its own space and its own way of being explored.' },
  { n: 'II', title: 'Interactive Digital Museum', text: 'Inventions are connected, compared and traced from the first wheel to the first microprocessor.' },
  { n: 'III', title: 'Next-Generation Engineering Education', text: 'English is learned by doing: researching, presenting, designing, playing and reflecting.' },
];

export default function Home() {
  useDocumentTitle('');
  const { data } = usePortfolio();
  const ref = useReveal<HTMLDivElement>([data]);
  const s = data?.student;

  return (
    <div ref={ref} className="home">
      <section className="hx">
        <div className="container">
          <div className="hx__top anim" style={{ ['--d' as string]: '0ms' }}>
            <span>{s?.university ?? 'Islam Karimov Tashkent State Technical University'}</span>
            <span>English Language · {s?.academicYear ?? '2026–2027'}</span>
          </div>

          <h1 className="hx__title anim" style={{ ['--d' as string]: '120ms' }}>
            <span className="hx__light">Engineering</span>
            <span className="hx__bold">the Future</span>
          </h1>

          <div className="hx__grid">
            {s && (
              <dl className="placard anim" style={{ ['--d' as string]: '260ms' }}>
                <div className="placard__name">
                  <dt>Student</dt>
                  <dd>{s.fullName}</dd>
                </div>
                <div><dt>University</dt><dd>{s.university}</dd></div>
                <div><dt>Faculty</dt><dd>{s.faculty}</dd></div>
                <div><dt>Field of study</dt><dd>{s.field}</dd></div>
                <div><dt>Subject</dt><dd>{s.subject}</dd></div>
                <div><dt>Group</dt><dd>{s.group} · {s.course}</dd></div>
              </dl>
            )}
            <div className="hx__side anim" style={{ ['--d' as string]: '380ms' }}>
              <p className="hx__lead">{data?.project.tagline ?? 'A journey through inventions, innovation and the technologies shaping tomorrow.'}</p>
              <p className="hx__slogan">Explore. Create. Communicate.</p>
              <div className="hx__actions">
                <a href={href('/projects')} className="btn btn--primary">Explore the Projects <Icon name="arrow-right" className="arrow" /></a>
                <a href={href('/exhibition')} className="btn">Enter the Exhibition</a>
                <a href={href('/about')} className="btn btn--ghost">View Student Portfolio</a>
              </div>
              <dl className="hx__stats">
                <div><dt>{data?.stats.projects ?? 8}</dt><dd>Academic projects</dd></div>
                <div><dt>{data?.stats.hours ?? 76}</dt><dd>Learning hours</dd></div>
                <div><dt>1</dt><dd>Engineering journey</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="section catalogue">
        <div className="container">
          <div className="catalogue__head reveal">
            <h2>The Exhibits</h2>
            <p className="lead">Eight independent works for the English Language course, each built as an exhibit of its own.</p>
          </div>
          <ol className="catalogue__grid">
            {data?.modules.map((m, i) => (
              <li key={m.id} className="reveal" style={{ transitionDelay: `${(i % 4) * 70}ms` }}>
                <a href={href(`/projects/${m.slug}`)} className="cat-item">
                  <span className="cat-item__cover"><ExhibitCover number={m.number} compact /></span>
                  <span className="cat-item__meta">{m.exhibit}</span>
                  <span className="cat-item__title">{m.title}</span>
                  <span className="cat-item__sub">{m.subtitle}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section halls">
        <div className="container split">
          <div className="reveal">
            <h2>Three ideas,<br />one digital space.</h2>
            <p className="lead">A single journey from the history of technology to the engineering of tomorrow — not eight separate assignments placed on a website.</p>
          </div>
          <ol className="halls__list">
            {HALLS.map((h) => (
              <li key={h.n} className="halls__item reveal">
                <span className="halls__n">{h.n}</span>
                <div><h3>{h.title}</h3><p className="muted">{h.text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section lab-teaser">
        <div className="container">
          <div className="lab-teaser__head reveal"><h2>Working tools, not pictures of tools.</h2></div>
          <div className="lab-teaser__grid">
            <a className="lab-tile lab-tile--wide reveal" href={href('/projects/smart-city')}>
              <span className="lab-tile__k">Exhibit 13 · Team game</span>
              <span className="lab-tile__title">Mission: Save the Smart City</span>
              <span className="lab-tile__text">Restore seven city districts by solving technical English tasks — alone or in competing teams.</span>
              <span className="lab-tile__cta">Play <Icon name="arrow-right" size={16} /></span>
            </a>
            <a className="lab-tile reveal" href={href('/projects/internet-survey')}>
              <span className="lab-tile__k">Exhibit 10 · Research</span>
              <span className="lab-tile__title">Internet Survey</span>
              <span className="lab-tile__text">Anonymous questionnaire by QR code, counted automatically.</span>
              <span className="lab-tile__cta">Open <Icon name="arrow-right" size={16} /></span>
            </a>
            <a className="lab-tile reveal" href={href('/projects/technology-timeline')}>
              <span className="lab-tile__k">Exhibit 15 · Kipling method</span>
              <span className="lab-tile__title">Timeline of Progress</span>
              <span className="lab-tile__text">Who, what, when, where, why and how — for ten technologies.</span>
              <span className="lab-tile__cta">Explore <Icon name="arrow-right" size={16} /></span>
            </a>
          </div>
        </div>
      </section>

      {data && (
        <section className="section student-strip">
          <div className="container student-strip__inner reveal">
            <div>
              <h2 className="student-strip__name">Project status</h2>
              <p className="muted">Honest progress of every exhibit. Content marked “in preparation” is added as it is completed.</p>
            </div>
            <div>
              {data.modules.map((m) => (
                <a key={m.id} href={href(`/projects/${m.slug}`)} className="student-strip__row">
                  <span className="student-strip__n">{m.number}</span>
                  <span className="student-strip__t">{m.title}</span>
                  <StatusChip status={m.status} />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
