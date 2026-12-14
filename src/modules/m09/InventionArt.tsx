import type { ReactElement } from 'react';

// Blueprint-style line illustrations for each invention, drawn on a 200×200 grid.
const C = '#00C8EF', A = '#FFB547', W = '#F5F8FC', M = '#94A3B8';
const s = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const ART: Record<string, ReactElement> = {
  wheel: (
    <g {...s}>
      <circle cx="100" cy="100" r="62" stroke={W} strokeWidth="3" />
      <circle cx="100" cy="100" r="52" stroke={M} strokeWidth="1" />
      <circle cx="100" cy="100" r="10" stroke={A} strokeWidth="3" />
      {[0, 30, 60, 90, 120, 150].map((a) => <path key={a} d="M100 48V152" stroke={W} strokeWidth="2" transform={`rotate(${a} 100 100)`} />)}
      <path d="M20 170H180" stroke={C} strokeWidth="1.5" strokeDasharray="6 6" />
      <path d="M60 172l-8 10M100 172l-8 10M140 172l-8 10" stroke={M} />
    </g>
  ),
  printing: (
    <g {...s}>
      <path d="M40 40H160V60H40Z" stroke={W} strokeWidth="2.5" />
      <path d="M100 60V100" stroke={W} strokeWidth="4" />
      <path d="M70 34L130 34" stroke={A} strokeWidth="3" />
      <path d="M55 100H145V120H55Z" stroke={C} strokeWidth="2.5" />
      <path d="M40 130H160V150H40Z" stroke={W} strokeWidth="2" />
      {[60, 76, 92, 108, 124, 140].map((x) => <rect key={x} x={x} y="104" width="10" height="12" stroke={C} />)}
      <path d="M45 160V180M155 160V180M40 180H160" stroke={M} strokeWidth="2" />
    </g>
  ),
  steam: (
    <g {...s}>
      <rect x="30" y="90" width="60" height="80" stroke={W} strokeWidth="2.5" />
      <path d="M40 170c0-12 40-12 40 0" stroke={A} strokeWidth="2" />
      <path d="M90 110H110V70H150" stroke={C} strokeWidth="2.5" />
      <rect x="110" y="60" width="20" height="60" stroke={W} strokeWidth="2.5" />
      <path d="M120 60V36H170" stroke={W} strokeWidth="3" />
      <circle cx="170" cy="36" r="4" fill={A} />
      <rect x="140" y="120" width="34" height="40" stroke={C} strokeWidth="2" strokeDasharray="5 4" />
      <text x="140" y="176" fill={M} fontSize="9" fontFamily="monospace">CONDENSER</text>
      <path d="M45 82c0-12 10-12 10-24M65 82c0-12 10-12 10-24" stroke={M} />
    </g>
  ),
  telegraph: (
    <g {...s}>
      <path d="M30 150H170" stroke={W} strokeWidth="3" />
      <path d="M60 150V120H140V150" stroke={W} strokeWidth="2" />
      <path d="M80 112L140 100" stroke={C} strokeWidth="3" />
      <circle cx="144" cy="99" r="7" stroke={A} strokeWidth="2.5" />
      <path d="M80 112V120" stroke={M} strokeWidth="2" />
      <g fill={C}><rect x="40" y="60" width="10" height="6" /><rect x="56" y="60" width="26" height="6" /><rect x="88" y="60" width="10" height="6" /><rect x="104" y="60" width="26" height="6" /><rect x="136" y="60" width="26" height="6" /></g>
      <path d="M30 80H170" stroke={M} strokeDasharray="2 4" />
    </g>
  ),
  telephone: (
    <g {...s}>
      <path d="M60 40H140V70H60Z" stroke={W} strokeWidth="2.5" />
      <path d="M100 70V150" stroke={W} strokeWidth="3" />
      <path d="M70 150H130V170H70Z" stroke={W} strokeWidth="2.5" />
      <path d="M140 55c18 0 26 14 26 30s-8 30-26 30" stroke={C} strokeWidth="2.5" />
      <circle cx="140" cy="115" r="8" stroke={A} strokeWidth="2.5" />
      <path d="M40 90c-8 10-8 30 0 40M28 82c-14 16-14 40 0 56" stroke={C} />
    </g>
  ),
  bulb: (
    <g {...s}>
      <path d="M100 30c-30 0-48 22-48 46 0 20 14 32 22 44 4 6 6 14 6 20h40c0-6 2-14 6-20 8-12 22-24 22-44 0-24-18-46-48-46z" stroke={W} strokeWidth="2.5" />
      <path d="M84 140V96l8-10 8 14 8-14 8 10v44" stroke={A} strokeWidth="2.5" />
      <path d="M80 150H120M82 160H118M88 170H112" stroke={M} strokeWidth="2.5" />
      <path d="M30 70H44M156 70H170M48 30l10 10M152 30l-10 10" stroke={C} strokeWidth="2" />
    </g>
  ),
  transistor: (
    <g {...s}>
      <path d="M70 60H130V120H70Z" stroke={W} strokeWidth="2.5" />
      <path d="M80 120V170M100 120V170M120 120V170" stroke={M} strokeWidth="3" />
      <text x="74" y="186" fill={C} fontSize="10" fontFamily="monospace">E    B    C</text>
      <circle cx="100" cy="90" r="18" stroke={C} strokeWidth="2" />
      <path d="M94 78V102M94 90H80M94 84L108 76M94 96L108 104" stroke={A} strokeWidth="2" />
      <path d="M104 101l4 3-5 1" stroke={A} strokeWidth="2" />
    </g>
  ),
  ic: (
    <g {...s}>
      <rect x="50" y="50" width="100" height="100" stroke={C} strokeWidth="2.5" />
      {[62, 78, 94, 110, 126, 138].map((v) => <path key={v} d={`M${v} 50V34M${v} 150V166M50 ${v}H34M150 ${v}H166`} stroke={M} strokeWidth="2" />)}
      <rect x="76" y="76" width="48" height="48" stroke={W} strokeWidth="2" />
      <path d="M76 90H60M124 110H140M90 76V60M110 124V140" stroke={C} />
      <rect x="92" y="92" width="16" height="16" fill={A} />
    </g>
  ),
  cpu: (
    <g {...s}>
      <rect x="40" y="70" width="120" height="60" stroke={W} strokeWidth="2.5" />
      {Array.from({ length: 8 }, (_, i) => 50 + i * 14).map((x) => <path key={x} d={`M${x} 70V56M${x} 130V144`} stroke={M} strokeWidth="2" />)}
      <rect x="54" y="82" width="30" height="36" stroke={C} />
      <rect x="90" y="82" width="22" height="16" stroke={C} />
      <rect x="90" y="102" width="22" height="16" stroke={C} />
      <rect x="118" y="82" width="30" height="36" stroke={A} />
      <text x="56" y="166" fill={C} fontSize="10" fontFamily="monospace">4-BIT · 1971</text>
    </g>
  ),
  internet: (
    <g {...s}>
      {[[50, 60], [150, 50], [40, 150], [160, 150], [100, 100]].map(([x, y], i) => (
        <rect key={i} x={x - 12} y={y - 12} width="24" height="24" stroke={i === 4 ? A : W} strokeWidth="2.5" />
      ))}
      <path d="M62 66L88 92M138 58L112 92M52 138L88 108M148 138L112 108M62 60H138M52 150H148" stroke={C} strokeWidth="1.5" />
      <rect x="70" y="72" width="6" height="6" fill={C} /><rect x="124" y="124" width="6" height="6" fill={A} />
    </g>
  ),
  web: (
    <g {...s}>
      <path d="M30 40H170V160H30Z" stroke={W} strokeWidth="2.5" />
      <path d="M30 58H170" stroke={W} strokeWidth="2" />
      <circle cx="42" cy="49" r="3" fill={A} /><circle cx="54" cy="49" r="3" fill={M} />
      <path d="M44 76H120M44 90H150M44 104H100" stroke={M} strokeWidth="2" />
      <path d="M100 104H140" stroke={C} strokeWidth="2.5" />
      <path d="M140 104c10 10 0 30 -20 34" stroke={C} strokeDasharray="4 4" />
      <rect x="44" y="124" width="70" height="24" stroke={C} />
    </g>
  ),
  ai: (
    <g {...s}>
      {[50, 100, 150].map((y) => <circle key={`a${y}`} cx="40" cy={y} r="8" stroke={W} strokeWidth="2" />)}
      {[40, 80, 120, 160].map((y) => <circle key={`b${y}`} cx="100" cy={y} r="8" stroke={C} strokeWidth="2" />)}
      {[75, 125].map((y) => <circle key={`c${y}`} cx="160" cy={y} r="9" stroke={A} strokeWidth="2.5" />)}
      {[50, 100, 150].flatMap((y1) => [40, 80, 120, 160].map((y2) => <path key={`${y1}-${y2}`} d={`M48 ${y1}L92 ${y2}`} stroke={M} strokeWidth="0.8" />))}
      {[40, 80, 120, 160].flatMap((y1) => [75, 125].map((y2) => <path key={`x${y1}-${y2}`} d={`M108 ${y1}L151 ${y2}`} stroke={M} strokeWidth="0.8" />))}
    </g>
  ),
};

export function InventionArt({ id, size }: { id: string; size?: number }) {
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" className="inv-art">
      {ART[id] ?? null}
    </svg>
  );
}
