// QR Code generator (ISO/IEC 18004): byte mode, error-correction level M,
// versions 1–10 (up to 213 bytes — enough for any survey URL). Written
// locally so the survey QR code also works offline and without a CDN.

const EC_M: { total: number; ecPerBlock: number; blocks: [number, number][] }[] = [
  // [count, dataCodewordsPerBlock]
  { total: 26, ecPerBlock: 10, blocks: [[1, 16]] },
  { total: 44, ecPerBlock: 16, blocks: [[1, 28]] },
  { total: 70, ecPerBlock: 26, blocks: [[1, 44]] },
  { total: 100, ecPerBlock: 18, blocks: [[2, 32]] },
  { total: 134, ecPerBlock: 24, blocks: [[2, 43]] },
  { total: 172, ecPerBlock: 16, blocks: [[4, 27]] },
  { total: 196, ecPerBlock: 18, blocks: [[4, 31]] },
  { total: 242, ecPerBlock: 22, blocks: [[2, 38], [2, 39]] },
  { total: 292, ecPerBlock: 22, blocks: [[3, 36], [2, 37]] },
  { total: 346, ecPerBlock: 26, blocks: [[4, 43], [1, 44]] },
];
const ALIGN: number[][] = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

// GF(256) arithmetic, primitive polynomial 0x11d
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
(() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const gmul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    poly.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= gmul(c, EXP[i]); });
    poly = next;
  }
  return poly;
}
function rsRemainder(data: number[], degree: number): number[] {
  const gen = rsGenerator(degree);
  const res = new Array(degree).fill(0);
  for (const b of data) {
    const factor = b ^ res.shift()!;
    res.push(0);
    for (let i = 0; i < degree; i++) res[i] ^= gmul(gen[i + 1], factor);
  }
  return res;
}

function utf8(s: string): number[] { return Array.from(new TextEncoder().encode(s)); }

export interface QrMatrix { size: number; modules: boolean[][]; version: number; }

export function encodeQr(text: string): QrMatrix {
  const bytes = utf8(text);
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    const cap = EC_M[v - 1].blocks.reduce((s, [n, d]) => s + n * d, 0);
    const countBits = v < 10 ? 8 : 16;
    if (4 + countBits + bytes.length * 8 <= cap * 8) { version = v; break; }
  }
  if (!version) throw new Error('Text too long for QR versions 1–10');
  const spec = EC_M[version - 1];
  const dataCap = spec.blocks.reduce((s, [n, d]) => s + n * d, 0);

  // Bit stream
  const bits: number[] = [];
  const put = (val: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(0b0100, 4);
  put(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0; data.length < dataCap; pad++) data.push(pad % 2 ? 0x11 : 0xec);

  // Split into blocks, add error correction, interleave
  const blocks: number[][] = [];
  let off = 0;
  for (const [n, d] of spec.blocks) for (let i = 0; i < n; i++) { blocks.push(data.slice(off, off + d)); off += d; }
  const ecBlocks = blocks.map((b) => rsRemainder(b, spec.ecPerBlock));
  const codewords: number[] = [];
  const maxD = Math.max(...blocks.map((b) => b.length));
  for (let i = 0; i < maxD; i++) blocks.forEach((b) => i < b.length && codewords.push(b[i]));
  for (let i = 0; i < spec.ecPerBlock; i++) ecBlocks.forEach((b) => codewords.push(b[i]));

  const size = version * 4 + 17;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () => new Array(size).fill(null));
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r: number, c: number, v: boolean) => { grid[r][c] = v; reserved[r][c] = true; };

  const finder = (r: number, c: number) => {
    for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
      const rr = r + i, cc = c + j;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
      const on = i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4));
      set(rr, cc, on);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const al = ALIGN[version - 1];
  const last = al[al.length - 1];
  for (const r of al) for (const c of al) {
    if ((r === 6 && c === 6) || (r === 6 && c === last) || (r === last && c === 6)) continue; // finder corners
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  }
  set(size - 8, 8, true); // dark module
  // Reserve format areas
  for (let i = 0; i < 9; i++) { if (!reserved[8][i]) reserved[8][i] = true; if (!reserved[i][8]) reserved[i][8] = true; }
  for (let i = 0; i < 8; i++) { reserved[8][size - 1 - i] = true; reserved[size - 1 - i][8] = true; }
  if (version >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { reserved[i][size - 11 + j] = true; reserved[size - 11 + j][i] = true; }

  // Place data (zig-zag)
  const dataBits: number[] = [];
  codewords.forEach((cw) => { for (let i = 7; i >= 0; i--) dataBits.push((cw >>> i) & 1); });
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        if (reserved[r][c]) continue;
        grid[r][c] = k < dataBits.length ? dataBits[k++] === 1 : false;
      }
    }
  }

  const MASKS: ((r: number, c: number) => boolean)[] = [
    (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (_r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  const formatBits = (mask: number) => {
    const d = (0b00 << 3) | mask; // EC level M = 00
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((d << 10) | rem) ^ 0x5412;
  };
  const versionBits = () => {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    return (version << 12) | rem;
  };

  const build = (mask: number): boolean[][] => {
    // Function patterns keep their values; data cells are XOR-ed with the mask
    const m = grid.map((row, r) => row.map((v, c) => (reserved[r][c] ? !!v : !!v !== MASKS[mask](r, c))));
    const f = formatBits(mask);
    const bit = (i: number) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) m[i][8] = bit(i);
    m[7][8] = bit(6); m[8][8] = bit(7); m[8][7] = bit(8);
    for (let i = 9; i < 15; i++) m[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) m[8][size - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) m[size - 15 + i][8] = bit(i);
    m[size - 8][8] = true;
    if (version >= 7) {
      const vb = versionBits();
      for (let i = 0; i < 18; i++) {
        const bit = ((vb >>> i) & 1) === 1;
        const a = Math.floor(i / 3), b = (i % 3) + size - 11;
        m[a][b] = bit; m[b][a] = bit;
      }
    }
    return m;
  };

  const penalty = (m: boolean[][]) => {
    let p = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < size; i++) {
      let run = 1;
      for (let j = 1; j < size; j++) {
        const a = pass ? m[j][i] : m[i][j], b = pass ? m[j - 1][i] : m[i][j - 1];
        if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
      }
    }
    for (let i = 0; i < size - 1; i++) for (let j = 0; j < size - 1; j++) {
      const v = m[i][j];
      if (v === m[i + 1][j] && v === m[i][j + 1] && v === m[i + 1][j + 1]) p += 3;
    }
    const pat = [true, false, true, true, true, false, true, false, false, false, false];
    const patR = [...pat].reverse();
    for (let i = 0; i < size; i++) for (let j = 0; j <= size - 11; j++) {
      for (const pt of [pat, patR]) {
        if (pt.every((v, k2) => m[i][j + k2] === v)) p += 40;
        if (pt.every((v, k2) => m[j + k2][i] === v)) p += 40;
      }
    }
    const dark = m.flat().filter(Boolean).length;
    p += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    return p;
  };

  let best = build(0), bestP = penalty(best);
  for (let mask = 1; mask < 8; mask++) {
    const m = build(mask), pp = penalty(m);
    if (pp < bestP) { best = m; bestP = pp; }
  }
  return { size, modules: best, version };
}

/** Returns an SVG path string (one unit per module) for rendering or export. */
export function qrPath(q: QrMatrix): string {
  let d = '';
  q.modules.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c} ${r}h1v1h-1z`; }));
  return d;
}
