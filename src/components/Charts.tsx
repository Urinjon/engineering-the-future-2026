// Accessible SVG charts used by the survey dashboard. Every chart carries a
// visually hidden data table so screen readers get the exact numbers.
const PALETTE = ['#00C8EF', '#FFB547', '#F5F8FC', '#3DA5C9', '#C98A2E', '#94A3B8', '#7FE3F7', '#FFD79A'];
export const colorAt = (i: number) => PALETTE[i % PALETTE.length];

export interface Datum { label: string; value: number; }

const pct = (v: number, total: number) => (total ? Math.round((v / total) * 1000) / 10 : 0);

function SrTable({ caption, rows, total, unit = 'responses' }: { caption: string; rows: Datum[]; total: number; unit?: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr><th>Option</th><th>{unit}</th><th>Percent</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{r.value}</td><td>{pct(r.value, total)}%</td></tr>)}</tbody>
    </table>
  );
}

/** Horizontal bars. `total` is the base for percentages (respondents, for multi-select questions). */
export function BarChart({ data, total, title }: { data: Datum[]; total: number; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="chart chart--bar">
      <div aria-hidden="true">
        {data.map((d, i) => (
          <div key={d.label} className="bar-row">
            <span className="bar-row__label">{d.label}</span>
            <span className="bar-row__track">
              <span className="bar-row__fill" style={{ width: `${(d.value / max) * 100}%`, background: i === 0 ? undefined : undefined }} />
            </span>
            <span className="bar-row__val mono">{d.value}<span className="muted"> · {pct(d.value, total)}%</span></span>
          </div>
        ))}
      </div>
      <SrTable caption={title} rows={data} total={total} />
    </figure>
  );
}

export function DonutChart({ data, title, centerLabel }: { data: Datum[]; title: string; centerLabel?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 70, STROKE = 26, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <figure className="chart chart--donut">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth={STROKE} />
        {total > 0 && data.map((d, i) => {
          const len = (d.value / total) * C;
          const el = <circle key={d.label} cx="100" cy="100" r={R} fill="none" stroke={colorAt(i)} strokeWidth={STROKE} strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 100 100)" />;
          acc += len;
          return el;
        })}
        <text x="100" y="98" textAnchor="middle" className="donut__n">{total}</text>
        <text x="100" y="118" textAnchor="middle" className="donut__l">{centerLabel ?? 'responses'}</text>
      </svg>
      <ul className="legend" aria-hidden="true">
        {data.map((d, i) => (
          <li key={d.label}><span className="legend__sw" style={{ background: colorAt(i) }} />{d.label}<span className="mono muted">{pct(d.value, total)}%</span></li>
        ))}
      </ul>
      <SrTable caption={title} rows={data} total={total} />
    </figure>
  );
}

/** 100% stacked bars: one bar per group, segments = categories. */
export function StackedChart({ groups, categories, title }: { groups: { label: string; values: number[] }[]; categories: string[]; title: string }) {
  return (
    <figure className="chart chart--stacked">
      <div aria-hidden="true">
        {groups.map((g) => {
          const total = g.values.reduce((s, v) => s + v, 0);
          return (
            <div key={g.label} className="stack-row">
              <span className="stack-row__label">{g.label}<span className="mono muted"> n={total}</span></span>
              <span className="stack-row__bar">
                {total === 0 ? <span className="stack-row__empty">no responses</span> : g.values.map((v, i) => v > 0 && (
                  <span key={i} className="stack-row__seg" style={{ width: `${(v / total) * 100}%`, background: colorAt(i) }} title={`${categories[i]}: ${pct(v, total)}%`}>
                    {v / total >= 0.12 && <span>{Math.round((v / total) * 100)}%</span>}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
      </div>
      <ul className="legend legend--row" aria-hidden="true">
        {categories.map((c, i) => <li key={c}><span className="legend__sw" style={{ background: colorAt(i) }} />{c}</li>)}
      </ul>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>Group</th>{categories.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{groups.map((g) => <tr key={g.label}><td>{g.label}</td>{g.values.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  );
}
