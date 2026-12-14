import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/hooks';
import { Icon } from '../../components/Icon';

/**
 * Real-time 360° concept model of RescueBot rendered with Canvas 2D:
 * flat-shaded polygons with painter's depth sorting. Parts move
 * apart along their own axis for the exploded view. Drag to rotate.
 */
type V3 = [number, number, number];
interface Mesh { part: string; faces: V3[][]; color: [number, number, number]; explode: V3; }

const CY: [number, number, number] = [0, 200, 239];
const AM: [number, number, number] = [255, 181, 71];
const BODY: [number, number, number] = [26, 44, 72];
const DARK: [number, number, number] = [16, 26, 44];
const STEEL: [number, number, number] = [120, 136, 160];

function box(c: V3, s: V3): V3[][] {
  const [x, y, z] = c, [w, h, d] = [s[0] / 2, s[1] / 2, s[2] / 2];
  const v = (a: number, b: number, e: number): V3 => [x + a * w, y + b * h, z + e * d];
  return [
    [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], [v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)],
    [v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1)], [v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1)],
    [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)], [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)],
  ];
}
/** Cylinder with axis along X (wheels/tracks) or Y (vertical). */
function cyl(c: V3, r: number, len: number, axis: 'x' | 'y', n = 14): V3[][] {
  const faces: V3[][] = [];
  const ring = (off: number) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, p = Math.cos(a) * r, q = Math.sin(a) * r;
    return (axis === 'x' ? [c[0] + off, c[1] + p, c[2] + q] : [c[0] + p, c[1] + off, c[2] + q]) as V3;
  });
  const A = ring(-len / 2), B = ring(len / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push(axis === 'x' ? [A[i], A[j], B[j], B[i]] : [A[j], A[i], B[i], B[j]]); }
  faces.push(axis === 'x' ? [...A].reverse() : A, axis === 'x' ? B : [...B].reverse());
  return faces;
}
/** Rounded track: a stadium-shaped prism along Z with thickness along X. */
function track(x: number): V3[][] {
  const pts: [number, number][] = [];
  const R = 0.32, L = 0.75, y0 = 0.62;
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + (i / 8) * Math.PI; pts.push([y0 + Math.cos(a) * -R, -L + Math.sin(a) * -R]); }
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; pts.push([y0 + Math.cos(a) * -R, L + Math.sin(a) * -R]); }
  const w = 0.14;
  const A = pts.map(([y, z]) => [x - w, y, z] as V3), B = pts.map(([y, z]) => [x + w, y, z] as V3);
  const faces: V3[][] = [];
  for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; faces.push([A[i], B[i], B[j], A[j]]); }
  faces.push([...A].reverse(), B);
  return faces;
}

function buildRobot(): Mesh[] {
  return [
    { part: 'tracks', faces: [...track(-0.62), ...track(0.62)], color: DARK, explode: [0, 0.35, 0] },
    { part: 'tracks', faces: [...cyl([-0.62, 0.62, -0.75], 0.2, 0.3, 'x'), ...cyl([-0.62, 0.62, 0.75], 0.2, 0.3, 'x'), ...cyl([0.62, 0.62, -0.75], 0.2, 0.3, 'x'), ...cyl([0.62, 0.62, 0.75], 0.2, 0.3, 'x')], color: STEEL, explode: [0, 0.35, 0] },
    { part: 'body', faces: box([0, 0.36, 0], [1.0, 0.42, 1.5]), color: BODY, explode: [0, 0, 0] },
    { part: 'gas', faces: box([0, 0.36, -0.82], [0.6, 0.18, 0.14]), color: AM, explode: [0, 0, -0.5] },
    { part: 'antenna', faces: [...cyl([0.34, -0.25, 0.6], 0.025, 0.8, 'y', 6), ...box([0.34, 0.12, 0.6], [0.12, 0.06, 0.12])], color: STEEL, explode: [0.4, -0.4, 0.3] },
    { part: 'mast', faces: cyl([0, -0.15, 0.25], 0.06, 0.62, 'y', 8), color: STEEL, explode: [0, -0.45, 0] },
    { part: 'camera', faces: [...box([0, -0.52, 0.12], [0.44, 0.2, 0.26]), ...cyl([-0.1, -0.52, -0.02], 0.06, 0.1, 'y', 10)], color: BODY, explode: [0, -0.85, -0.2] },
    { part: 'lidar', faces: cyl([0, 0.1, -0.35], 0.16, 0.14, 'y', 16), color: CY, explode: [0, -0.6, -0.35] },
    { part: 'audio', faces: box([-0.42, 0.22, -0.5], [0.12, 0.1, 0.24]), color: CY, explode: [-0.5, -0.1, -0.2] },
  ];
}

// Anchor points for hotspots (in model space, before explode offset)
const ANCHORS: Record<string, V3> = {
  lidar: [0, 0.02, -0.35], camera: [0, -0.62, 0.12], mast: [0.07, -0.2, 0.25], gas: [0, 0.36, -0.9],
  audio: [-0.48, 0.18, -0.5], antenna: [0.34, -0.62, 0.6], body: [0.5, 0.36, 0.3], tracks: [0.76, 0.62, 0.1],
};

function rot([x, y, z]: V3, yaw: number, pitch: number): V3 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

export function RobotViewer({ parts, selected, onSelect }: { parts: { id: string; name: string }[]; selected: string | null; onSelect: (id: string | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [explode, setExplode] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hotspots, setHotspots] = useState<{ id: string; x: number; y: number; front: boolean }[]>([]);
  const reduced = useReducedMotion();
  const state = useRef({ yaw: 0.7, pitch: 0.38, drag: false, lx: 0, ly: 0, explode: 0, target: 0, auto: true, selected: null as string | null });
  state.current.target = explode;
  state.current.auto = auto && !reduced;
  state.current.selected = selected;

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext('2d')!;
    const meshes = buildRobot();
    let raf = 0, w = 0, h = 0, dpr = 1, frame = 0;
    const resize = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(cv);
    const s = state.current;
    const down = (e: PointerEvent) => { s.drag = true; s.lx = e.clientX; s.ly = e.clientY; cv.setPointerCapture(e.pointerId); setAuto(false); };
    const move = (e: PointerEvent) => { if (!s.drag) return; s.yaw += (e.clientX - s.lx) * 0.01; s.pitch = Math.max(-0.2, Math.min(1.1, s.pitch + (e.clientY - s.ly) * 0.006)); s.lx = e.clientX; s.ly = e.clientY; };
    const up = () => { s.drag = false; };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    const draw = () => {
      if (s.auto && !s.drag) s.yaw += 0.006;
      s.explode += (s.target - s.explode) * 0.12;
      const scale = Math.min(w, h) * 0.36, cx = w / 2, cy = h * 0.5;
      const proj = (p: V3): [number, number, number] => { const r = rot(p, s.yaw, s.pitch); const f = 6 / (6 + r[2]); return [cx + r[0] * scale * f, cy + r[1] * scale * f, r[2]]; };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // floor grid + shadow
      ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        const a = proj([i * 0.4, 0.95, -1.6]), b = proj([i * 0.4, 0.95, 1.6]), c2 = proj([-1.6, 0.95, i * 0.4]), d = proj([1.6, 0.95, i * 0.4]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(c2[0], c2[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
      }
      const polys: { pts: [number, number, number][]; z: number; fill: string; stroke: string }[] = [];
      const light: V3 = [-0.4, -0.8, -0.45];
      for (const m of meshes) {
        const off: V3 = [m.explode[0] * s.explode, m.explode[1] * s.explode, m.explode[2] * s.explode];
        const hi = s.selected === m.part;
        for (const f of m.faces) {
          const world = f.map((p) => [p[0] + off[0], p[1] + off[1], p[2] + off[2]] as V3);
          const rv = world.map((p) => rot(p, s.yaw, s.pitch));
          // normal (camera space) for culling and shading
          const [a, b, c] = rv;
          const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          const len = Math.hypot(n[0], n[1], n[2]) || 1;
          // Winding differs between primitives, so shade by |n·l| and rely on depth sorting instead of culling
          const lum = Math.abs((n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / len);
          const k = 0.45 + 0.75 * lum;
          const col = m.color.map((ch) => Math.min(255, Math.round(ch * k + (hi ? 30 : 0))));
          const pts = world.map(proj);
          polys.push({ pts, z: pts.reduce((sum, p) => sum + p[2], 0) / pts.length, fill: `rgb(${col.join(',')})`, stroke: hi ? 'rgba(255,181,71,0.95)' : 'rgba(0,200,239,0.28)' });
        }
      }
      polys.sort((p, q) => q.z - p.z);
      for (const p of polys) {
        ctx.beginPath(); p.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
        ctx.fillStyle = p.fill; ctx.fill(); ctx.strokeStyle = p.stroke; ctx.lineWidth = 1; ctx.stroke();
      }
      // hotspot positions (update React state at ~10 fps)
      if (frame++ % 6 === 0) {
        setHotspots(Object.entries(ANCHORS).map(([id, a]) => {
          const m = meshes.find((x) => x.part === id)!;
          const p = proj([a[0] + m.explode[0] * s.explode, a[1] + m.explode[1] * s.explode, a[2] + m.explode[2] * s.explode]);
          return { id, x: p[0], y: p[1], front: p[2] < 0.35 };
        }));
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
  }, []);

  return (
    <div className="robot">
      <canvas ref={canvas} className="robot__canvas" aria-label="RescueBot concept model. Drag to rotate 360 degrees." role="img" />
      <div className="robot__hotspots">
        {hotspots.map((hs, i) => {
          const part = parts.find((p) => p.id === hs.id);
          if (!part) return null;
          return (
            <button key={hs.id} className={`hotspot${selected === hs.id ? ' is-on' : ''}${hs.front ? '' : ' is-back'}`} style={{ left: hs.x, top: hs.y }} onClick={() => onSelect(selected === hs.id ? null : hs.id)} aria-label={part.name} title={part.name}>
              <span>{i + 1}</span>
            </button>
          );
        })}
      </div>
      <div className="robot__controls">
        <label className="robot__slider">
          <span className="label">Exploded view</span>
          <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(Number(e.target.value))} aria-label="Exploded view amount" />
        </label>
        <button className="btn btn--sm" onClick={() => setExplode(explode > 0.5 ? 0 : 1)}><Icon name="layers" size={16} /> {explode > 0.5 ? 'Assemble' : 'Explode'}</button>
        <button className="btn btn--sm btn--ghost" onClick={() => setAuto((a) => !a)} aria-pressed={auto}><Icon name={auto ? 'pause' : 'rotate'} size={16} /> {auto ? 'Stop rotation' : 'Auto-rotate'}</button>
        <span className="robot__hint mono"><Icon name="rotate" size={14} /> Drag to rotate 360°</span>
      </div>
    </div>
  );
}
