import { href, navigate } from '../lib/router';
import { usePortfolio, type Reference } from '../lib/content';
import { useDocumentTitle } from '../lib/hooks';
import { ContentErrorView, Loading } from '../components/Chrome';
import { DownloadList, type Generators } from '../components/ModuleShell';
import { Icon } from '../components/Icon';

const KIND_LABEL: Record<Reference['kind'], string> = {
  organisation: 'Scientific & educational organisations',
  university: 'Universities',
  company: 'Technology companies',
  publication: 'Publications',
  historical: 'Historical references',
};

export default function Resources() {
  useDocumentTitle('Resources');
  const { data, error, loading } = usePortfolio();
  if (loading) return <Loading />;
  if (error || !data) return <ContentErrorView message={error ?? ''} />;

  // Generated documents live inside their modules; the Download Center opens them there.
  const goto = (slug: string, action: string) => () => navigate(`/projects/${slug}?action=${action}`);
  const generators: Generators = {
    'rescuebot-leaflet': goto('rescuebot', 'print-leaflet'),
    'timeline-a2': goto('technology-timeline', 'print-a2'),
    'fishbone-svg': goto('smart-homes', 'export-svg'),
    'fishbone-a3': goto('smart-homes', 'print-a3'),
  };
  const byKind = new Map<string, Reference[]>();
  data.references.forEach((r) => byKind.set(r.kind, [...(byKind.get(r.kind) ?? []), r]));
  const usedBy = (id: string) => data.modules.filter((m) => m.references.includes(id)).map((m) => m.number);

  return (
    <div className="resources">
      <section className="container resources__head">
        <span className="eyebrow">Resources</span>
        <h1>Resources &amp; Downloads</h1>
        <p className="lead">Every source used on the platform, and every document that can be downloaded or printed. Files appear as downloadable only when they actually exist.</p>
        <div className="row" style={{ marginTop: 24 }}>
          <a href={href('/resources#downloads')} className="btn btn--primary"><Icon name="download" size={16} /> Download Center</a>
          <a href={href('/resources#sources')} className="btn">Academic sources</a>
        </div>
      </section>

      <section id="downloads" className="container section--tight">
        <div className="section-head">
          <span className="eyebrow">Print &amp; Download Center</span>
          <h2>Download Center</h2>
        </div>
        <div className="downloads-grid">
          <div>
            <h4>Platform</h4>
            <DownloadList items={data.centralDownloads} />
          </div>
          {data.modules.map((m) => (
            <div key={m.id}>
              <h4><span className="mono cyan">{m.number}</span> {m.title}</h4>
              <DownloadList items={m.downloads} generators={generators} />
            </div>
          ))}
        </div>
        <div className="notice notice--cyan" style={{ marginTop: 32 }}>
          <Icon name="printer" />
          <div><strong>Printing.</strong> Print layouts hide navigation and animation automatically. The leaflet prints on A4, the fishbone diagram on A3 and the timeline on A2. To make a PDF, choose “Save as PDF” as the printer.</div>
        </div>
      </section>

      <section id="sources" className="container section--tight">
        <div className="section-head">
          <span className="eyebrow">Academic sources</span>
          <h2>Sources</h2>
          <p className="muted measure">Historical facts on the platform are taken only from the sources below. Concept modules (University 2050, RescueBot, Smart Homes) are original engineering concepts and are labelled as such.</p>
        </div>
        {[...byKind.entries()].map(([kind, refs]) => (
          <div key={kind} className="source-group">
            <h4>{KIND_LABEL[kind as Reference['kind']]}</h4>
            <ul className="source-list">
              {refs.map((r) => (
                <li key={r.id}>
                  <span className="source-list__pub">{r.publisher}</span>
                  {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title} <Icon name="external" size={12} /></a> : r.title}
                  <span className="source-list__used mono">Used in {usedBy(r.id).map((n) => `M${n}`).join(', ') || '—'}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="source-group">
          <h4>Typefaces and assets</h4>
          <ul className="source-list">
            <li><span className="source-list__pub">Rasmus Andersson</span>Inter and Inter Display — SIL Open Font License 1.1 (stored locally)</li>
            <li><span className="source-list__pub">DejaVu Fonts</span>DejaVu Sans Mono — Bitstream Vera / DejaVu licence (stored locally)</li>
            <li><span className="source-list__pub">This project</span>All illustrations, diagrams and the 3D compositions are drawn in code for this platform. No external images are used.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
