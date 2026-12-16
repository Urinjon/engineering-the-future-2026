import { useCallback, useEffect, useRef, useState } from 'react';
import { href, navigate, type Route } from '../lib/router';
import { completion, usePortfolio } from '../lib/content';
import { useDocumentTitle, useFullscreen, useKey, useReducedMotion } from '../lib/hooks';
import { ContentErrorView, Loading, LogoMark, StatusChip } from '../components/Chrome';
import { ExhibitCover } from '../components/ExhibitCover';
import { Icon } from '../components/Icon';

const SLIDE_MS = 12000;

/**
 * Exhibition Mode: a kiosk presentation for TVs, projectors and touch panels.
 * Keyboard: ←/→ previous/next · Space play/pause · 1–8 jump · F fullscreen · Enter open · Esc leave.
 * Touch: swipe left/right, tap the module strip.
 */
export default function ExpoMode({ route }: { route: Route }) {
  useDocumentTitle('Exhibition Mode');
  const { data, error, loading } = usePortfolio();
  const reduced = useReducedMotion();
  const fs = useFullscreen<HTMLDivElement>();
  const [index, setIndex] = useState(() => Math.max(0, Number(route.query.get('i') ?? 0) || 0));
  const [playing, setPlaying] = useState(!reduced);
  const [cycle, setCycle] = useState(0); // restarts the progress bar
  const touchX = useRef<number | null>(null);
  const n = data?.modules.length ?? 0;
  const slides = n + 1; // title slide + modules

  const go = useCallback((i: number) => { setIndex(((i % slides) + slides) % slides); setCycle((c) => c + 1); }, [slides]);

  useEffect(() => {
    if (!playing || !slides) return;
    const t = window.setTimeout(() => go(index + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [playing, index, cycle, go, slides]);

  useKey((e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') go(index + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(index - 1);
    else if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); }
    else if (e.key.toLowerCase() === 'f') fs.toggle();
    else if (e.key === 'Escape' && !document.fullscreenElement) navigate('/exhibition');
    else if (e.key === 'Enter' && index > 0 && data) navigate(`/projects/${data.modules[index - 1].slug}`);
    else if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) go(Number(e.key));
    else if (e.key === '0') go(0);
  }, [index, n, data, go]);

  if (loading) return <Loading />;
  if (error || !data) return <ContentErrorView message={error ?? ''} />;
  const m = index > 0 ? data.modules[index - 1] : null;

  return (
    <div
      ref={fs.ref}
      className="expo"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <header className="expo__top">
        <span className="expo__brand"><LogoMark size={36} /><span>ENGINEERING THE FUTURE <span className="amber">2026</span></span></span>
        <span className="expo__clock mono">{index === 0 ? 'OVERVIEW' : `EXHIBIT ${m!.number}`} · {String(index).padStart(2, '0')}/{String(n).padStart(2, '0')}</span>
      </header>

      <div className="expo__stage" key={index}>
        {m ? (
          <div className="expo__slide">
            <div className="expo__text">
              <div className="row"><span className="eyebrow">Exhibit {m.number} · {m.exhibit}</span><StatusChip status={m.status} /></div>
              <div className="expo__num" aria-hidden="true">{m.number}</div>
              <h1 className="expo__title">{m.title}</h1>
              <p className="expo__sub">{m.subtitle}</p>
              <p className="expo__summary">{m.summary}</p>
              <div className="expo__facts">
                <span><span className="label">Academic task</span>{m.academicTask}</span>
                <span><span className="label">Build status</span>{completion(m).done} of {completion(m).total} items complete</span>
              </div>
            </div>
            <div className="expo__art"><ExhibitCover number={m.number} kind={m.exhibit} title={m.title} /></div>
          </div>
        ) : (
          <div className="expo__slide expo__slide--title">
            <LogoMark size={120} />
            <h1 className="expo__hero">Engineering the Future</h1>
            <p className="expo__slogan mono">Explore. Create. Communicate.</p>
            <p className="expo__summary">{data.project.tagline}</p>
            <p className="expo__student">{data.student.fullName} · {data.student.field} · {data.student.university}</p>
          </div>
        )}
      </div>

      <div className="expo__progress" aria-hidden="true">
        <span key={`${index}-${cycle}-${playing}`} className={playing ? 'is-running' : ''} style={{ animationDuration: `${SLIDE_MS}ms` }} />
      </div>

      <footer className="expo__bottom">
        <div className="expo__controls">
          <button className="btn btn--icon" onClick={() => go(index - 1)} aria-label="Previous"><Icon name="chevron-left" size={22} /></button>
          <button className="btn btn--icon btn--primary" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}><Icon name={playing ? 'pause' : 'play'} size={20} /></button>
          <button className="btn btn--icon" onClick={() => go(index + 1)} aria-label="Next"><Icon name="chevron-right" size={22} /></button>
          {fs.supported && <button className="btn btn--icon" onClick={fs.toggle} aria-label="Fullscreen"><Icon name={fs.active ? 'minimize' : 'maximize'} size={20} /></button>}
        </div>
        <nav className="expo__strip" aria-label="Select module">
          <button className={index === 0 ? 'is-active' : ''} onClick={() => go(0)}>00</button>
          {data.modules.map((x, i) => (
            <button key={x.id} className={index === i + 1 ? 'is-active' : ''} onClick={() => go(i + 1)} title={x.title}>{x.number}</button>
          ))}
        </nav>
        <div className="expo__exit">
          {m && <a className="btn btn--sm" href={href(`/projects/${m.slug}`)}>Open exhibit <Icon name="arrow-right" size={16} /></a>}
          <a className="btn btn--sm btn--ghost" href={href('/exhibition')}><Icon name="x" size={16} /> Exit</a>
        </div>
      </footer>
      <p className="expo__keys mono"><Icon name="keyboard" size={14} /> ← → navigate · Space play/pause · 1–8 jump · F fullscreen · Enter open</p>
    </div>
  );
}
