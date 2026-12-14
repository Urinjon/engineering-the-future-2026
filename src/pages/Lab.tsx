import { href } from '../lib/router';
import { useDocumentTitle, useReveal } from '../lib/hooks';
import { Icon } from '../components/Icon';

const TOOLS = [
  { m: '13', slug: 'smart-city', icon: 'trophy', title: 'Mission: Save the Smart City', kind: 'Team learning game', text: 'Seven failing city districts, seven kinds of technical English task. Single-player or team competition, with a timer, levels, scoring and a live City Health indicator.', works: 'Fully offline' },
  { m: '10', slug: 'internet-survey', icon: 'chart', title: 'Internet Survey Platform', kind: 'Research instrument', text: 'Anonymous questionnaire answered from phones via QR code. Responses are stored on the server and counted automatically into bar, donut and stacked charts with filters and exports.', works: 'Responses need the server; the dashboard caches for offline viewing' },
  { m: '15', slug: 'technology-timeline', icon: 'layers', title: 'Kipling Timeline Explorer', kind: 'Spatial timeline', text: 'Zoom and drag through 1844–1989. Each milestone answers Who, What, When, Where, Why and How, and shows which technology it depended on.', works: 'Fully offline' },
  { m: '16', slug: 'smart-homes', icon: 'cpu', title: 'Fishbone Analyser', kind: 'Cause-and-effect diagram', text: 'An Ishikawa diagram for traditional homes. Open each bone to see the causes and the matching smart-home solutions; export as SVG or print at A3.', works: 'Fully offline' },
  { m: '12', slug: 'rescuebot', icon: 'rotate', title: 'RescueBot 360° Viewer', kind: 'Concept model', text: 'Rotate the robot, switch to the exploded view and inspect every subsystem. Prints as a two-sided A4 tri-fold leaflet.', works: 'Fully offline' },
  { m: '11', slug: 'university-2050', icon: 'video', title: 'Campus 2050 Presenter', kind: 'Virtual campus + presenter console', text: 'Click through seven districts of a future university, then present them full-screen with a timer and speaker notes during a video call.', works: 'Video call needs internet' },
  { m: '09', slug: 'popular-inventions', icon: 'eye', title: 'Museum of Inventions', kind: 'Digital museum', text: 'Twelve inventions on a timeline, a connections map and an electronics evolution map, with a presentation mode for the classroom.', works: 'Fully offline' },
];

export default function Lab() {
  useDocumentTitle('Interactive Lab');
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="lab">
      <section className="container lab__head">
        <span className="eyebrow">Interactive Lab</span>
        <h1>Interactive Lab</h1>
        <p className="lead">The working instruments of the portfolio in one place. Everything listed here is functional — nothing is a mock-up.</p>
      </section>
      <ul className="container lab-list">
        {TOOLS.map((t) => (
          <li key={t.slug} className="reveal">
            <a href={href(`/projects/${t.slug}`)} className="lab-row">
              <span className="lab-row__icon"><Icon name={t.icon} size={28} /></span>
              <span className="lab-row__main">
                <span className="label">Exhibit {t.m} · {t.kind}</span>
                <span className="lab-row__title">{t.title}</span>
                <span className="lab-row__text">{t.text}</span>
              </span>
              <span className="lab-row__works"><Icon name={t.works.startsWith('Fully') ? 'check' : 'info'} size={14} /> {t.works}</span>
              <span className="btn btn--sm">Launch <Icon name="arrow-right" size={16} className="arrow" /></span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
