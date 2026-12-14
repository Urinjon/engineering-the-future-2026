import { useEffect, useState } from 'react';
import { load, save } from '../lib/storage';
import { useReducedMotion } from '../lib/hooks';

const DURATION = 3000; // ms — the brief asks for no more than 2–3 s including the fade-out

/** Cinematic intro: coordinate grid → circuit traces → logo assembly → slogan → hand-off. */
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

  // Circuit traces: orthogonal paths converging on the chip
  const traces = [
    'M0 180 H260 V300 H420', 'M0 540 H220 V420 H420', 'M1440 220 H1180 V330 H1020', 'M1440 600 H1200 V470 H1020',
    'M520 0 V150 H640 V260', 'M900 0 V120 H800 V260', 'M600 900 V760 H660 V640', 'M840 900 V780 H780 V640',
  ];
  return (
    <div className={`intro${leaving ? ' is-leaving' : ''}${reduced ? ' is-reduced' : ''}`} role="dialog" aria-label="Introduction">
      <svg className="intro__svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id="intro-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="rgba(148,163,184,0.10)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect className="intro__grid" width="1440" height="900" fill="url(#intro-grid)" />
        <g className="intro__axes" stroke="rgba(0,200,239,0.35)" strokeWidth="1">
          <line x1="0" y1="450" x2="1440" y2="450" />
          <line x1="720" y1="0" x2="720" y2="900" />
        </g>
        <g className="intro__ticks" fill="#94A3B8" fontFamily="ETF Mono, monospace" fontSize="11">
          <text x="732" y="440">0.000</text>
          <text x="1340" y="440">X+ 720</text>
          <text x="732" y="24">Y+ 450</text>
        </g>
        <g className="intro__traces" fill="none" stroke="#00C8EF" strokeWidth="1.5">
          {traces.map((d, i) => <path key={i} d={d} pathLength={1} style={{ animationDelay: `${180 + i * 50}ms` }} />)}
        </g>
        <g className="intro__pads" fill="#00C8EF">
          {[[420, 300], [420, 420], [1020, 330], [1020, 470], [640, 260], [800, 260], [660, 640], [780, 640]].map(([x, y], i) => (
            <rect key={i} x={x - 4} y={y - 4} width="8" height="8" style={{ animationDelay: `${700 + i * 40}ms` }} />
          ))}
        </g>
        <g transform="translate(720 450) scale(0.42)">
        <g className="intro__chip">
          <path d="M-170 -130 H170 V100 H-40 L-110 170 V100 H-170 Z" fill="#0B1628" stroke="#00C8EF" strokeWidth="4" strokeLinejoin="round" />
          <text className="intro__letter" x="0" y="40" textAnchor="middle" fill="#F5F8FC" fontSize="150" fontWeight="700" fontFamily="Inter Display, Inter, sans-serif">EN</text>
          <circle className="intro__node" cx="150" cy="-110" r="14" fill="#FFB547" />
        </g>
        </g>
      </svg>
      <div className="intro__text">
        <div className="intro__title">ENGINEERING THE FUTURE</div>
        <div className="intro__slogan">Explore. Create. Communicate.</div>
        <div className="intro__cred">
          <span className="intro__name">Ismoilova Farangiza Faxritdinovna</span>
          <span>Islam Karimov Tashkent State Technical University</span>
          <span>Electronics and Instrumentation · English Language · Group 30k-25</span>
        </div>
      </div>
      <button className="intro__skip btn btn--sm" onClick={skip}>Skip Intro</button>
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
