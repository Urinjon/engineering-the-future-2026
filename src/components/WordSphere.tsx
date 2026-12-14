import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../lib/hooks';

/**
 * Hero visual for an English Language portfolio: a slowly rotating 3D sphere of
 * English words from the course (skills, grammar, technical vocabulary).
 * Pointer movement tilts the sphere; reduced-motion users get a still frame.
 */
const WORDS = [
  'Explore', 'Create', 'Communicate', 'Speaking', 'Listening', 'Reading', 'Writing', 'Vocabulary', 'Grammar',
  'Pronunciation', 'Fluency', 'Presentation', 'Survey', 'Leaflet', 'Timeline', 'Reflection', 'Debate', 'Essay',
  'invention', 'innovation', 'engineer', 'circuit', 'sensor', 'robot', 'network', 'future', 'smart city',
  'Who?', 'What?', 'When?', 'Where?', 'Why?', 'How?', 'Hello', 'Thank you', 'Let me explain…', 'In my opinion',
  'Present Simple', 'Passive Voice', 'Conditionals', 'B2', 'IELTS', 'feedback', 'teamwork', 'question', 'idea',
];
const HIGHLIGHT = new Set(['Explore', 'Create', 'Communicate', 'English']);

export function WordSphere({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1;
    const resize = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(cv);

    // Fibonacci sphere distribution
    const n = WORDS.length;
    const pts = WORDS.map((word, i) => {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
      return { word, x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });
    let ay = 0, ax = -0.25, tx = -0.25, vy = 0.0028, raf = 0, t0 = performance.now();
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); tx = ((e.clientY - r.top) / r.height - 0.5) * 0.9; vy = 0.0028 + ((e.clientX - r.left) / r.width - 0.5) * 0.01; };
    window.addEventListener('pointermove', move, { passive: true });

    const draw = (time: number) => {
      const t = (time - t0) / 1000;
      ay += reduced ? 0 : vy; ax += (tx - ax) * 0.04;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.38, cx = w / 2, cy = h / 2;
      // orbit rings
      ctx.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k === 1 ? 'rgba(255,181,71,0.22)' : 'rgba(0,200,239,0.16)';
        ctx.beginPath(); ctx.ellipse(cx, cy, R * (1.08 + k * 0.1), R * (0.28 + k * 0.08), -0.35 + k * 0.4 + (reduced ? 0 : t * 0.05 * (k % 2 ? -1 : 1)), 0, Math.PI * 2); ctx.stroke();
      }
      const proj = pts.map((p) => {
        const cyA = Math.cos(ay), syA = Math.sin(ay);
        let x = p.x * cyA + p.z * syA, z = -p.x * syA + p.z * cyA;
        const cxA = Math.cos(ax), sxA = Math.sin(ax);
        const y = p.y * cxA - z * sxA; z = p.y * sxA + z * cxA;
        const f = 2.6 / (2.6 + z);
        return { word: p.word, sx: cx + x * R * f, sy: cy + y * R * f, z, f };
      }).sort((a, b) => b.z - a.z);
      for (const p of proj) {
        const front = (1 - p.z) / 2; // 0 back … 1 front
        const hi = HIGHLIGHT.has(p.word);
        const size = (hi ? 22 : 13) * p.f + front * 6;
        ctx.font = `${hi ? 700 : front > 0.6 ? 600 : 400} ${size}px "Inter Display", Inter, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const a = 0.12 + front * 0.88;
        ctx.fillStyle = hi ? `rgba(255,181,71,${a})` : front > 0.7 ? `rgba(245,248,252,${a})` : `rgba(0,200,239,${a * 0.9})`;
        ctx.fillText(p.word, p.sx, p.sy);
      }
      // centre monogram
      ctx.font = `700 ${R * 0.42}px "Inter Display", Inter, sans-serif`;
      ctx.fillStyle = 'rgba(245,248,252,0.06)';
      ctx.fillText('EN', cx, cy + R * 0.02);
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('pointermove', move); };
  }, [reduced]);

  return <canvas ref={ref} className={className} role="img" aria-label="A rotating sphere of English words: skills, grammar and technical vocabulary from the course" />;
}
