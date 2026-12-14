import type { ReactElement, ReactNode } from 'react';

// Technical line illustrations used as the visual signature of each exhibit
// (exhibition floor, project index, Exhibition Mode previews).
const C = '#00C8EF', A = '#FFB547', W = '#F5F8FC', M = '#94A3B8';

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 240 240" fill="none" strokeLinecap="square" role="img" aria-label={label}>
      <g stroke="rgba(148,163,184,0.14)">
        {[40, 80, 120, 160, 200].map((v) => <path key={v} d={`M${v} 0V240M0 ${v}H240`} />)}
      </g>
      {children}
    </svg>
  );
}

const ART: Record<string, () => ReactElement> = {
  '09': () => (
    <Frame label="Wheel evolving into a microchip">
      <circle cx="78" cy="120" r="46" stroke={W} strokeWidth="2" />
      <circle cx="78" cy="120" r="8" stroke={W} strokeWidth="2" />
      {[0, 45, 90, 135].map((a) => <path key={a} d="M78 74V166" stroke={W} strokeWidth="1.5" transform={`rotate(${a} 78 120)`} />)}
      <path d="M124 120H150" stroke={M} strokeDasharray="4 4" />
      <rect x="152" y="92" width="56" height="56" stroke={C} strokeWidth="2" />
      {[100, 112, 124, 136].map((y) => <path key={y} d={`M152 ${y}H142M208 ${y}H218`} stroke={C} />)}
      <rect x="170" y="110" width="20" height="20" fill={A} />
    </Frame>
  ),
  '10': () => (
    <Frame label="Bar and donut charts">
      {[[40, 70], [70, 110], [100, 50], [130, 130]].map(([x, h], i) => <rect key={i} x={x} y={190 - h} width="20" height={h} stroke={i === 3 ? A : C} strokeWidth="2" />)}
      <path d="M30 190H160" stroke={M} />
      <circle cx="190" cy="70" r="30" stroke={C} strokeWidth="10" strokeDasharray="120 200" />
      <circle cx="190" cy="70" r="30" stroke={A} strokeWidth="10" strokeDasharray="50 200" strokeDashoffset="-120" />
    </Frame>
  ),
  '11': () => (
    <Frame label="Isometric campus">
      <path d="M120 60L200 106 120 152 40 106Z" stroke={M} />
      <path d="M90 100v-38l30-17 30 17v38" stroke={C} strokeWidth="2" />
      <path d="M90 62l30 17 30-17M120 79v38" stroke={C} />
      <path d="M150 120v-20l24-14 24 14v20" stroke={W} strokeWidth="1.5" />
      <path d="M58 118v-16l18-10 18 10v16" stroke={A} strokeWidth="1.5" />
      <circle cx="120" cy="180" r="4" fill={A} />
      <path d="M120 152v24" stroke={A} strokeDasharray="3 3" />
    </Frame>
  ),
  '12': () => (
    <Frame label="Tracked rescue robot">
      <rect x="54" y="140" width="132" height="34" rx="17" stroke={W} strokeWidth="2" />
      {[72, 100, 128, 156].map((x) => <circle key={x} cx={x + 6} cy="157" r="8" stroke={M} />)}
      <path d="M74 140V112H166V140" stroke={C} strokeWidth="2" />
      <path d="M120 112V86M104 86H136V66H104Z" stroke={C} strokeWidth="2" />
      <circle cx="120" cy="76" r="5" fill={A} />
      <path d="M140 76c14 0 24 10 24 24M140 66c22 0 36 14 36 36" stroke={A} />
    </Frame>
  ),
  '13': () => (
    <Frame label="Smart city skyline">
      <path d="M30 190H210" stroke={M} />
      <path d="M40 190V120H70V190M78 190V80H108V190M116 190V140H140V190M148 190V100H178V190M184 190V130H204V190" stroke={C} strokeWidth="2" />
      {[[90, 96], [90, 116], [160, 116], [160, 136], [52, 136]].map(([x, y], i) => <rect key={i} x={x} y={y} width="6" height="6" fill={i % 2 ? A : W} />)}
      <path d="M93 60V80M88 64h10" stroke={A} strokeWidth="2" />
    </Frame>
  ),
  '14': () => (
    <Frame label="Journal pages with a path">
      <path d="M50 60H118V190H50Z M122 60H190V190H122Z" stroke={W} strokeWidth="1.5" />
      {[84, 100, 116, 132].map((y) => <path key={y} d={`M62 ${y}H106`} stroke={M} />)}
      <path d="M134 170C150 150 140 120 160 110S176 80 178 72" stroke={C} strokeWidth="2" strokeDasharray="5 5" />
      <circle cx="134" cy="170" r="4" fill={C} /><circle cx="178" cy="72" r="5" fill={A} />
    </Frame>
  ),
  '15': () => (
    <Frame label="Timeline with milestones">
      <path d="M24 120H216" stroke={W} strokeWidth="2" />
      {[44, 84, 124, 164, 200].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 120V${i % 2 ? 150 : 90}`} stroke={i === 4 ? A : C} />
          <rect x={x - 5} y="115" width="10" height="10" fill={i === 4 ? A : C} />
        </g>
      ))}
      <path d="M44 90C80 60 120 60 164 90" stroke={M} strokeDasharray="3 4" />
    </Frame>
  ),
  '16': () => (
    <Frame label="Fishbone diagram">
      <path d="M30 120H180" stroke={W} strokeWidth="2" />
      <path d="M180 100L212 120 180 140Z" stroke={A} strokeWidth="2" />
      {[60, 100, 140].map((x) => <path key={x} d={`M${x} 120L${x - 24} 76M${x} 120L${x - 24} 164`} stroke={C} strokeWidth="1.5" />)}
      {[48, 88, 128].map((x) => <path key={x} d={`M${x} 98H${x - 14}M${x} 142H${x - 14}`} stroke={M} />)}
    </Frame>
  ),
};

export function ExhibitArt({ number }: { number: string }) {
  const Art = ART[number];
  return Art ? <Art /> : null;
}
