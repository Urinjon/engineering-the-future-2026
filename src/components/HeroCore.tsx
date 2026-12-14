import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../lib/hooks';

/**
 * Lightweight real-time 3D composition (no WebGL dependency): a microchip on a
 * circuit plane, wrapped in three orbital systems. Rendered with Canvas 2D and
 * a small perspective projector, so it runs on ordinary laptops and phones.
 * Pointer movement steers the camera; reduced-motion users get a still frame.
 */
type V3 = [number, number, number];

const CYAN = '0,200,239';
const AMBER = '255,181,71';
const WHITE = '245,248,252';

function rot([x, y, z]: V3, yaw: number, pitch: number): V3 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

export function HeroCore({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    // Camera state (eased toward the pointer target)
    let yaw = -0.6, pitch = 0.55, tYaw = yaw, tPitch = pitch;
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      tYaw = -0.6 + nx * 0.9;
      tPitch = 0.55 + ny * 0.35;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    // Geometry
    const chipH = 0.16, chipS = 1;
    const chipTop: V3[] = [[-chipS, -chipH, -chipS], [chipS, -chipH, -chipS], [chipS, -chipH, chipS], [-chipS, -chipH, chipS]];
    const chipBot: V3[] = chipTop.map(([x, , z]) => [x, chipH, z]);
    const pins: [V3, V3][] = [];
    for (let i = -3; i <= 3; i++) {
      const t = (i / 3.6) * chipS;
      pins.push([[t, 0, -chipS], [t, 0.1, -chipS - 0.32]], [[t, 0, chipS], [t, 0.1, chipS + 0.32]], [[-chipS, 0, t], [-chipS - 0.32, 0.1, t]], [[chipS, 0, t], [chipS + 0.32, 0.1, t]]);
    }
    // Die pattern on top face
    const die: [V3, V3][] = [];
    for (let i = -2; i <= 2; i++) {
      const t = i * 0.22;
      die.push([[-0.55, -chipH - 0.001, t], [0.55, -chipH - 0.001, t]], [[t, -chipH - 0.001, -0.55], [t, -chipH - 0.001, 0.55]]);
    }
    // Circuit traces on ground plane (y = 0.5)
    const traces: V3[][] = [];
    const seeds = [[1.4, 0], [-1.4, 0.4], [0.3, 1.4], [-0.5, -1.4], [1.4, -0.9], [-1.4, -0.8], [0.9, 1.4], [-1.1, 1.4]];
    seeds.forEach(([x, z], i) => {
      const dir = i % 2 ? 1 : -1;
      const p1: V3 = [x, 0.5, z];
      const p2: V3 = Math.abs(x) > Math.abs(z) ? [x + Math.sign(x) * 0.9, 0.5, z] : [x, 0.5, z + Math.sign(z) * 0.9];
      const p3: V3 = Math.abs(x) > Math.abs(z) ? [p2[0] + Math.sign(x) * 0.6, 0.5, z + dir * 0.6] : [x + dir * 0.6, 0.5, p2[2] + Math.sign(z) * 0.6];
      traces.push([p1, p2, p3]);
    });
    const orbits = [
      { r: 2.15, tiltX: 1.15, tiltZ: 0.25, speed: 0.22, color: CYAN, nodes: 3 },
      { r: 2.65, tiltX: 1.42, tiltZ: -0.5, speed: -0.14, color: AMBER, nodes: 2 },
      { r: 3.1, tiltX: 1.6, tiltZ: 0.9, speed: 0.09, color: WHITE, nodes: 1 },
    ];
    const orbitPoint = (o: (typeof orbits)[number], a: number): V3 => {
      // circle in XZ, tilted around X then Z
      let x = Math.cos(a) * o.r, y = 0, z = Math.sin(a) * o.r;
      const cx = Math.cos(o.tiltX - Math.PI / 2), sx = Math.sin(o.tiltX - Math.PI / 2);
      [y, z] = [y * cx - z * sx, y * sx + z * cx];
      const cz = Math.cos(o.tiltZ), sz = Math.sin(o.tiltZ);
      [x, y] = [x * cz - y * sz, x * sz + y * cz];
      return [x, y, z];
    };

    let raf = 0, t0 = performance.now(), visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !reduced) loop(); });
    io.observe(cv);

    const draw = (time: number) => {
      const t = (time - t0) / 1000;
      yaw += (tYaw + (reduced ? 0 : t * 0.05) - yaw) * 0.05;
      pitch += (tPitch - pitch) * 0.05;
      const scale = Math.min(w, h) * 0.17;
      const cx = w / 2, cy = h / 2 + h * 0.02;
      const proj = (p: V3): [number, number, number] => {
        const [x, y, z] = rot(p, yaw, pitch);
        const f = 7 / (7 + z);
        return [cx + x * scale * f, cy + y * scale * f, z];
      };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';

      const line = (a: V3, b: V3, rgb: string, alpha: number, width = 1) => {
        const pa = proj(a), pb = proj(b);
        const depth = (pa[2] + pb[2]) / 2;
        ctx.strokeStyle = `rgba(${rgb},${alpha * (depth > 0 ? 0.55 : 1)})`;
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      };

      // Ground grid
      for (let i = -4; i <= 4; i++) {
        const a = 0.06 + (4 - Math.abs(i)) * 0.012;
        line([i * 0.8, 0.5, -3.2], [i * 0.8, 0.5, 3.2], '148,163,184', a);
        line([-3.2, 0.5, i * 0.8], [3.2, 0.5, i * 0.8], '148,163,184', a);
      }
      // Traces with travelling signal
      traces.forEach((tr, i) => {
        for (let k = 0; k < tr.length - 1; k++) line(tr[k], tr[k + 1], CYAN, 0.45, 1.2);
        const end = proj(tr[tr.length - 1]);
        ctx.fillStyle = `rgba(${CYAN},0.9)`; ctx.fillRect(end[0] - 2.5, end[1] - 2.5, 5, 5);
        if (!reduced) {
          const u = (t * 0.5 + i * 0.37) % 1;
          const seg = u < 0.5 ? 0 : 1, lu = (u % 0.5) * 2;
          const a = tr[seg], b = tr[seg + 1];
          const p = proj([a[0] + (b[0] - a[0]) * lu, 0.5, a[2] + (b[2] - a[2]) * lu]);
          ctx.fillStyle = `rgba(${AMBER},0.95)`; ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Back halves of orbits (z > 0 is far side after rotation)
      const drawOrbit = (front: boolean) => {
        orbits.forEach((o) => {
          const steps = 120;
          for (let s = 0; s < steps; s++) {
            const a1 = (s / steps) * Math.PI * 2, a2 = ((s + 1) / steps) * Math.PI * 2;
            const p1 = orbitPoint(o, a1), p2 = orbitPoint(o, a2);
            const z = rot(p1, yaw, pitch)[2];
            if (front === z <= 0) line(p1, p2, o.color, o.color === WHITE ? 0.22 : 0.42, 1);
          }
          for (let n = 0; n < o.nodes; n++) {
            const a = (reduced ? 0.8 : t * o.speed) * Math.PI * 2 + (n / o.nodes) * Math.PI * 2;
            const p = orbitPoint(o, a);
            const pr = proj(p);
            if (front === pr[2] <= 0) {
              ctx.fillStyle = `rgba(${o.color},1)`;
              ctx.beginPath(); ctx.arc(pr[0], pr[1], 3.5, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = `rgba(${o.color},0.35)`; ctx.lineWidth = 1;
              ctx.beginPath(); ctx.arc(pr[0], pr[1], 9, 0, Math.PI * 2); ctx.stroke();
            }
          }
        });
      };
      drawOrbit(false);

      // Chip body: side faces then top (painter's order by depth)
      const faces: V3[][] = [];
      for (let i = 0; i < 4; i++) faces.push([chipTop[i], chipTop[(i + 1) % 4], chipBot[(i + 1) % 4], chipBot[i]]);
      faces.push(chipBot, chipTop);
      faces
        .map((f) => ({ f, z: f.reduce((s, p) => s + rot(p, yaw, pitch)[2], 0) / f.length }))
        .sort((a, b) => b.z - a.z)
        .forEach(({ f }, idx) => {
          ctx.beginPath();
          f.forEach((p, i) => { const q = proj(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
          ctx.closePath();
          ctx.fillStyle = f === chipTop ? 'rgba(11,22,40,0.98)' : `rgba(8,16,30,${0.96 - idx * 0.02})`;
          ctx.fill();
          ctx.strokeStyle = f === chipTop ? `rgba(${CYAN},0.95)` : `rgba(${CYAN},0.35)`;
          ctx.lineWidth = f === chipTop ? 1.4 : 1;
          ctx.stroke();
        });
      pins.forEach(([a, b]) => line(a, b, '148,163,184', 0.75, 1.6));
      die.forEach(([a, b]) => line(a, b, CYAN, 0.18));
      // Core marker
      const c = proj([0, -chipH - 0.002, 0]);
      const pulse = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(t * 2.2);
      ctx.fillStyle = `rgba(${AMBER},${0.75 + 0.25 * pulse})`;
      ctx.fillRect(c[0] - 4, c[1] - 4, 8, 8);
      ctx.strokeStyle = `rgba(${AMBER},${0.25 * pulse})`;
      ctx.strokeRect(c[0] - 12 - pulse * 6, c[1] - 12 - pulse * 6, 24 + pulse * 12, 24 + pulse * 12);

      drawOrbit(true);
    };

    const loop = () => {
      cancelAnimationFrame(raf);
      const step = (time: number) => {
        draw(time);
        if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    if (reduced) { yaw = tYaw; pitch = tPitch; draw(performance.now()); } else loop();
    const onVis = () => !document.hidden && !reduced && loop();
    document.addEventListener('visibilitychange', onVis);
    const onResizeStill = () => reduced && draw(performance.now());
    window.addEventListener('resize', onResizeStill);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResizeStill);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduced]);

  return <canvas ref={canvas} className={className} role="img" aria-label="A microchip on a circuit board, circled by three orbital systems" />;
}
