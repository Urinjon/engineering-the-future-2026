import { useEffect, useState } from 'react';
import { load, save } from '../lib/storage';
import { useReducedMotion } from '../lib/hooks';

const DURATION = 3200; // ms — the brief asks for no more than 2–3 s including the fade-out

/** Intro: drawn rules, title, slogan and the student's academic credentials, then a fade into the platform. */
export function Intro({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const finish = () => {
      setLeaving(true);
      window.setTimeout(onDone, reduced ? 0 : 420);
    };
    const t = window.setTimeout(finish, reduced ? 900 : DURATION);
    const key = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && finish();
    window.addEventListener('keydown', key);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', key); };
  }, [onDone, reduced]);

  const skip = () => { setLeaving(true); window.setTimeout(onDone, 300); };

  return (
    <div className={`intro${leaving ? ' is-leaving' : ''}${reduced ? ' is-reduced' : ''}`} role="dialog" aria-label="Introduction">
      <div className="intro__frame">
        <span className="intro__rule" />
        <div className="intro__kicker">Islam Karimov Tashkent State Technical University</div>
        <div className="intro__title"><span>Engineering</span> <b>the Future</b></div>
        <div className="intro__slogan">Explore. Create. Communicate.</div>
        <div className="intro__cred">
          <span className="intro__name">Ismoilova Farangiza Faxritdinovna</span>
          <span>Faculty of Electronics and Automation Engineering · Electronics and Instrumentation</span>
          <span>English Language · Group 30k-25 · 2026–2027</span>
        </div>
        <span className="intro__rule intro__rule--b" />
      </div>
      <button className="intro__skip btn btn--sm btn--ghost" onClick={skip}>Skip Intro</button>
    </div>
  );
}

export function shouldShowIntro(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (params.has('intro')) return true;
  if (params.has('nointro')) return false;
  if (/^#\/(survey|expo|admin)/.test(window.location.hash)) return false; // kiosk, phone survey and admin open directly
  // Shown once per browser session: every new visit opens with the intro, in-app navigation does not repeat it
  try { return sessionStorage.getItem('etf2026:introSeen') !== '1'; } catch { return !load<boolean>('introSeen', false); }
}

export function markIntroSeen() {
  try { sessionStorage.setItem('etf2026:introSeen', '1'); } catch { save('introSeen', true); }
}
