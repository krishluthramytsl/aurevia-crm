// Lightweight inline-SVG charts — no chart library, works in light and dark
// via currentColor / CSS vars. Server-renderable (no client hooks).

export function BarChart({
  data,
  height = 160,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="ws-bars" style={{ height }}>
      {data.map((d, i) => (
        <div className="ws-bar-col" key={`${d.label}-${i}`}>
          <div className="ws-bar-track" style={{ height: height - 26 }}>
            <div
              className="ws-bar-fill"
              style={{ height: `${(d.value / max) * 100}%` }}
              title={`${d.label}: ${d.value}`}
            />
          </div>
          <span className="ws-bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  segments,
  size = 168,
  thickness = 22,
  centerTop,
  centerSub,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerTop?: string;
  centerSub?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="ws-donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ws-donut">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ws-border)" strokeWidth={thickness} />
        {total > 0 &&
          segments.map((seg, i) => {
            const len = (seg.value / total) * c;
            const dash = `${len} ${c - len}`;
            const el = (
              <circle
                key={`${seg.label}-${i}`}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={thickness}
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
            offset += len;
            return el;
          })}
        <text x="50%" y="46%" textAnchor="middle" className="ws-donut-top">
          {centerTop ?? total}
        </text>
        {centerSub && (
          <text x="50%" y="60%" textAnchor="middle" className="ws-donut-sub">
            {centerSub}
          </text>
        )}
      </svg>
      <ul className="ws-legend">
        {segments.map((seg, i) => (
          <li key={`${seg.label}-leg-${i}`}>
            <span className="dot" style={{ background: seg.color }} />
            {seg.label}
            <b>{seg.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
