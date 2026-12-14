import type { Zone } from '../../lib/game';

/** The living city: each district's windows light up as its tasks are solved. */
interface Building { x: number; w: number; h: number; roof: 'flat' | 'stack' | 'dome' | 'mast' | 'tower' | 'saw' | 'sensor'; }
const LAYOUT: Record<string, Building> = {
  hospital: { x: 30, w: 120, h: 170, roof: 'flat' },
  power: { x: 170, w: 130, h: 120, roof: 'stack' },
  water: { x: 320, w: 110, h: 100, roof: 'dome' },
  transport: { x: 450, w: 120, h: 150, roof: 'flat' },
  network: { x: 590, w: 90, h: 210, roof: 'mast' },
  factory: { x: 700, w: 150, h: 110, roof: 'saw' },
  environment: { x: 870, w: 100, h: 130, roof: 'sensor' },
};
const GROUND = 290;

export function CityMap({ zones, health, active, compact, celebrate }: { zones: Zone[]; health: Record<string, number>; active: string | null; compact?: boolean; celebrate?: boolean }) {
  return (
    <svg viewBox={compact ? '0 40 1000 290' : '0 0 1000 340'} className={`citymap${celebrate ? ' is-celebrate' : ''}`} role="img"
      aria-label={compact ? 'Smart City skyline' : `City map. ${zones.map((z) => `${z.name}: ${Math.round((health[z.id] ?? 0) * 100)}% restored`).join('. ')}`}>
      <defs>
        <linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B1628" stopOpacity="0" /><stop offset="1" stopColor="#0B1628" /></linearGradient>
      </defs>
      <rect x="0" y="0" width="1000" height={GROUND} fill="url(#city-sky)" />
      {/* Power and data links between districts */}
      <path d={`M90 ${GROUND - 175} Q 300 40 640 ${GROUND - 215}`} className="city-link" />
      <path d={`M235 ${GROUND - 125} C 400 120 700 140 920 ${GROUND - 135}`} className="city-link city-link--power" />
      <path d={`M0 ${GROUND}H1000`} className="city-ground" />
      {zones.map((z) => {
        const b = LAYOUT[z.id];
        if (!b) return null;
        const h = celebrate ? 1 : health[z.id] ?? 0;
        const top = GROUND - b.h;
        const cols = Math.floor((b.w - 20) / 16), rows = Math.floor((b.h - 24) / 18);
        const total = cols * rows;
        const lit = Math.round(total * (0.12 + 0.88 * h));
        const restored = h >= 0.67, broken = h < 0.34;
        const isActive = z.id === active;
        return (
          <g key={z.id} className={`city-b${restored ? ' is-ok' : ''}${broken ? ' is-broken' : ''}${isActive ? ' is-active' : ''}`}>
            <rect x={b.x} y={top} width={b.w} height={b.h} className="city-b__body" />
            {b.roof === 'stack' && <><rect x={b.x + 20} y={top - 50} width="16" height="50" className="city-b__body" /><rect x={b.x + 50} y={top - 36} width="16" height="36" className="city-b__body" /></>}
            {b.roof === 'dome' && <path d={`M${b.x + 10} ${top}a${(b.w - 20) / 2} 40 0 0 1 ${b.w - 20} 0`} className="city-b__body" />}
            {b.roof === 'mast' && <><path d={`M${b.x + b.w / 2} ${top}V${top - 60}M${b.x + b.w / 2 - 14} ${top - 40}H${b.x + b.w / 2 + 14}M${b.x + b.w / 2 - 9} ${top - 52}H${b.x + b.w / 2 + 9}`} className="city-b__line" /><circle cx={b.x + b.w / 2} cy={top - 62} r="4" className="city-b__beacon" /></>}
            {b.roof === 'saw' && <path d={`M${b.x} ${top}l25 -22v22l25 -22v22l25 -22v22l25 -22v22l25 -22v22l25 -22v22`} className="city-b__body" />}
            {b.roof === 'sensor' && <><path d={`M${b.x + b.w - 25} ${top}V${top - 34}`} className="city-b__line" /><circle cx={b.x + b.w - 25} cy={top - 40} r="8" className="city-b__line" /></>}
            {b.roof === 'flat' && z.id === 'hospital' && <path d={`M${b.x + b.w / 2 - 12} ${top - 14}h24M${b.x + b.w / 2} ${top - 26}v24`} className="city-b__cross" />}
            {Array.from({ length: total }, (_, i) => {
              const c = i % cols, r = Math.floor(i / cols);
              const on = ((i * 37) % total) < lit;
              return <rect key={i} x={b.x + 12 + c * 16} y={top + 14 + r * 18} width="9" height="10" className={on ? 'city-w is-on' : 'city-w'} style={celebrate ? { animationDelay: `${(b.x / 1000) * 900 + r * 40}ms` } : undefined} />;
            })}
            {!compact && (
              <>
                {broken && <path d={`M${b.x + b.w / 2} ${top - 76}l14 24h-28z M${b.x + b.w / 2} ${top - 68}v8 M${b.x + b.w / 2} ${top - 57}v1`} className="city-warn" />}
                {restored && <path d={`M${b.x + b.w / 2 - 9} ${top - 64}l6 6 12 -12`} className="city-check" />}
                <text x={b.x + b.w / 2} y={GROUND + 20} textAnchor="middle" className="city-label">{z.name}</text>
                <text x={b.x + b.w / 2} y={GROUND + 36} textAnchor="middle" className="city-pct">{Math.round(h * 100)}%</text>
                {isActive && <rect x={b.x - 6} y={top - (b.roof === 'mast' ? 70 : 34)} width={b.w + 12} height={b.h + (b.roof === 'mast' ? 76 : 40)} className="city-active" />}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
