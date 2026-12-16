// Exhibition-catalogue cover for each project: a calm colour field, a large
// numeral and one precise geometric motif. Used across the platform in place
// of small line drawings.
const TONES: Record<string, { a: string; b: string; motif: 'ring' | 'bars' | 'iso' | 'arc' | 'grid' | 'page' | 'line' | 'bone' }> = {
  '09': { a: '#FFB547', b: '#0B1628', motif: 'ring' },
  '10': { a: '#00C8EF', b: '#0B1628', motif: 'bars' },
  '11': { a: '#7FE3F7', b: '#0B1628', motif: 'iso' },
  '12': { a: '#FFB547', b: '#101A2C', motif: 'arc' },
  '13': { a: '#00C8EF', b: '#08121F', motif: 'grid' },
  '14': { a: '#F5F8FC', b: '#0B1628', motif: 'page' },
  '15': { a: '#FFB547', b: '#0B1628', motif: 'line' },
  '16': { a: '#00C8EF', b: '#0B1628', motif: 'bone' },
};

function Motif({ kind, color }: { kind: string; color: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 1.2, opacity: 0.55 };
  switch (kind) {
    case 'ring': return <g {...p}><circle cx="300" cy="120" r="90" /><circle cx="300" cy="120" r="60" /><path d="M300 30V210M210 120H390" opacity="0.4" /></g>;
    case 'bars': return <g {...p}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${240 + i * 30} 220V${200 - [60, 110, 80, 150, 120][i]}`} strokeWidth="10" opacity={0.25 + i * 0.1} />)}</g>;
    case 'iso': return <g {...p}><path d="M300 40L380 86 300 132 220 86Z" /><path d="M220 86V160L300 206 380 160V86M300 132V206" /></g>;
    case 'arc': return <g {...p}><path d="M200 200A110 110 0 0 1 400 120" /><path d="M230 210A80 80 0 0 1 380 150" /><circle cx="300" cy="130" r="6" fill={color} stroke="none" /></g>;
    case 'grid': return <g {...p}>{[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={240 + c * 34} y={50 + r * 34} width="24" height="24" opacity={(r + c) % 3 === 0 ? 0.9 : 0.3} />))}</g>;
    case 'page': return <g {...p}><path d="M230 40H330V210H230Z" /><path d="M250 80H310M250 100H310M250 120H295" opacity="0.5" /><path d="M340 60H390V220H290" opacity="0.4" /></g>;
    case 'line': return <g {...p}><path d="M190 130H410" /><>{[220, 270, 320, 370].map((x, i) => <g key={x}><path d={`M${x} 130V${i % 2 ? 160 : 100}`} /><rect x={x - 4} y="126" width="8" height="8" fill={color} stroke="none" /></g>)}</></g>;
    case 'bone': return <g {...p}><path d="M200 130H380L410 130" /><path d="M380 110L410 130 380 150" />{[240, 290, 340].map((x) => <path key={x} d={`M${x} 130L${x - 30} 80M${x} 130L${x - 30} 180`} />)}</g>;
    default: return null;
  }
}

export function ExhibitCover({ number, title, kind, compact }: { number: string; title?: string; kind?: string; compact?: boolean }) {
  const t = TONES[number] ?? TONES['09'];
  const id = `cov-${number}`;
  return (
    <svg viewBox="0 0 440 300" className={`cover${compact ? ' cover--compact' : ''}`} role="img" aria-label={title ? `Exhibit ${number}: ${title}` : `Exhibit ${number}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={id} cx="78%" cy="18%" r="95%">
          <stop offset="0" stopColor={t.a} stopOpacity="0.28" />
          <stop offset="0.55" stopColor={t.a} stopOpacity="0.04" />
          <stop offset="1" stopColor={t.b} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="300" fill={t.b} />
      <rect width="440" height="300" fill={`url(#${id})`} />
      <Motif kind={t.motif} color={t.a} />
      <text x="28" y="276" className="cover__num" fill="#F5F8FC">{number}</text>
      {!compact && kind && <text x="30" y="40" className="cover__kind" fill={t.a}>{kind.toUpperCase()}</text>}
      {!compact && title && <text x="412" y="276" textAnchor="end" className="cover__title" fill="#F5F8FC">{title}</text>}
    </svg>
  );
}
