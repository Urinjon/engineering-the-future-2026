import { href } from '../lib/router';
import { usePortfolio } from '../lib/content';
import { useDocumentTitle, useReveal } from '../lib/hooks';
import { WordSphere } from '../components/WordSphere';
import { Icon } from '../components/Icon';
import { ExhibitArt } from '../components/ExhibitArt';
import { StatusChip } from '../components/Chrome';

const HALLS = [
  { n: 'I', title: 'International Technology Exhibition', text: 'Every project is staged as an exhibit with its own space, its own visual language and its own way of being explored — the way engineering is shown at a world expo.' },
  { n: 'II', title: 'Interactive Digital Museum', text: 'History is not a list of dates here. Inventions are connected, compared before and after, and traced from the first wheel to the first microprocessor.' },
  { n: 'III', title: 'Next-Generation Engineering Education', text: 'English is learned by doing: running a real survey, presenting online, playing a team game, writing a reflection, and analysing a problem like an engineer.' },
];

export default function Home() {
  useDocumentTitle('');
  const { data } = usePortfolio();
  const ref = useReveal<HTMLDivElement>([data]);
  const stats = data?.stats ?? { projects: 8, hours: 76 };

  return (
    <div ref={ref} className="home">
      <section className="hero">
        <div className="hero__canvas-wrap">
          <WordSphere className="hero__canvas" />
          <span className="hero__coord hero__coord--tl mono">X 0.00 · Y 0.00</span>
          <span className="hero__coord hero__coord--br mono">ENGLISH · ENGINEERING · 2026</span>
        </div>
        <div className="container hero__content">
          {data && (
            <div className="cred anim" style={{ ['--d' as string]: '0ms' }}>
              <div className="cred__row cred__row--name"><span className="label">Student</span><strong>{data.student.fullName}</strong></div>
              <div className="cred__grid">
                <div><span className="label">University</span><span>{data.student.university}</span></div>
                <div><span className="label">Faculty</span><span>{data.student.faculty}</span></div>
                <div><span className="label">Field of study</span><span>{data.student.field}</span></div>
                <div><span className="label">Subject</span><span className="cyan">{data.student.subject}</span></div>
                <div><span className="label">Group · Course</span><span>{data.student.group} · {data.student.course}</span></div>
                <div><span className="label">Academic year</span><span>{data.student.academicYear}</span></div>
              </div>
            </div>
          )}
          <span className="eyebrow anim" style={{ ['--d' as string]: '120ms' }}>Interactive English Language &amp; Engineering Portfolio</span>
          <h1 className="hero__title anim" style={{ ['--d' as string]: '220ms' }}>
            Engineering<br />the Future
          </h1>
          <p className="hero__lead anim" style={{ ['--d' as string]: '360ms' }}>{data?.project.tagline ?? 'A journey through inventions, innovation and the technologies shaping tomorrow.'}</p>
          <div className="hero__actions anim" style={{ ['--d' as string]: '460ms' }}>
            <a href={href('/projects')} className="btn btn--primary">Explore the Projects <Icon name="arrow-right" className="arrow" /></a>
            <a href={href('/exhibition')} className="btn">Enter the Exhibition</a>
            <a href={href('/about')} className="btn btn--ghost">View Student Portfolio</a>
          </div>
          <dl className="hero__stats anim" style={{ ['--d' as string]: '560ms' }}>
            <div><dt className="display-num">{stats.projects}</dt><dd>Academic Projects</dd></div>
            <div><dt className="display-num">{stats.hours}</dt><dd>Learning Hours</dd></div>
            <div><dt className="display-num amber">1</dt><dd>Engineering Journey</dd></div>
          </dl>
        </div>
        <div className="hero__slogan mono" aria-hidden="true">Explore. Create. Communicate.</div>
      </section>

      <section className="section route">
        <div className="container">
          <div className="route__head reveal">
            <span className="eyebrow">The exhibition route</span>
            <h2>Eight exhibits.<br /><span className="muted">One continuous line.</span></h2>
          </div>
          <ol className="route__line">
            {data?.modules.map((m, i) => (
              <li key={m.id} className="route__stop reveal" style={{ transitionDelay: `${i * 60}ms` }}>
                <a href={href(`/projects/${m.slug}`)} className="route__link">
                  <span className="route__node" aria-hidden="true" />
                  <span className="route__num mono">{m.number}</span>
                  <span className="route__art"><ExhibitArt number={m.number} /></span>
                  <span className="route__title">{m.title}</span>
                  <span className="route__exhibit">{m.exhibit}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section halls">
        <div className="container split">
          <div className="reveal">
            <span className="eyebrow eyebrow--amber">Concept</span>
            <h2>Three ideas,<br />one digital space.</h2>
            <p className="lead">The platform is a single journey from the history of technology to the engineering of tomorrow — not eight separate assignments placed on a website.</p>
          </div>
          <ol className="halls__list">
            {HALLS.map((h) => (
              <li key={h.n} className="halls__item reveal">
                <span className="halls__n">{h.n}</span>
                <div>
                  <h3>{h.title}</h3>
                  <p className="muted">{h.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section lab-teaser grid-bg">
        <div className="container">
          <div className="lab-teaser__head reveal">
            <span className="eyebrow">Interactive Lab</span>
            <h2>Not pictures of tools.<br />Working tools.</h2>
          </div>
          <div className="lab-teaser__grid">
            <a className="lab-tile lab-tile--wide reveal" href={href('/projects/smart-city')}>
              <span className="label">Exhibit 13 · Team game</span>
              <span className="lab-tile__title">Mission: Save the Smart City</span>
              <span className="lab-tile__text">Restore seven city districts by solving technical English tasks — alone or in competing teams.</span>
              <span className="lab-tile__cta">Play <Icon name="arrow-right" size={16} /></span>
            </a>
            <a className="lab-tile reveal" href={href('/projects/internet-survey')}>
              <span className="label">Exhibit 10 · Research</span>
              <span className="lab-tile__title">Live Internet Survey</span>
              <span className="lab-tile__text">Anonymous questionnaire by QR code, counted automatically.</span>
              <span className="lab-tile__cta">Open dashboard <Icon name="arrow-right" size={16} /></span>
            </a>
            <a className="lab-tile reveal" href={href('/projects/smart-homes')}>
              <span className="label">Exhibit 16 · Analysis</span>
              <span className="lab-tile__title">Fishbone: Smart Homes</span>
              <span className="lab-tile__text">Six root causes, each linked to an engineering solution.</span>
              <span className="lab-tile__cta">Analyse <Icon name="arrow-right" size={16} /></span>
            </a>
          </div>
        </div>
      </section>

      {data && (
        <section className="section student-strip">
          <div className="container student-strip__inner reveal">
            <div>
              <span className="eyebrow">Student portfolio</span>
              <h2 className="student-strip__name">{data.student.fullName}</h2>
              <p className="muted">{data.student.field} · {data.student.faculty}<br />{data.student.university}</p>
            </div>
            <div className="student-strip__progress">
              {data.modules.map((m) => (
                <a key={m.id} href={href(`/projects/${m.slug}`)} className="student-strip__row">
                  <span className="mono cyan">{m.number}</span>
                  <span className="student-strip__t">{m.title}</span>
                  <StatusChip status={m.status} />
                </a>
              ))}
              <a href={href('/about')} className="btn" style={{ marginTop: 20 }}>View Student Portfolio <Icon name="arrow-right" className="arrow" /></a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
