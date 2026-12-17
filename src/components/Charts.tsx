import React from 'react';

export function BarChart({
  labels,
  values,
  unit = '',
  barColor = '#22c55e',
}: {
  labels: string[];
  values: number[];
  unit?: string;
  barColor?: string;
}) {
  if (!labels.length) {
    return <p className="text-sm text-[var(--mu)] py-6 text-center">No data available for this period.</p>;
  }
  const max = Math.max(...values, 1);
  const width = Math.max(360, labels.length * 64);

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} 190`} className="w-full min-w-[340px]" role="img" aria-label="Bar chart">
        {values.map((val, i) => {
          const barH = (val / max) * 115;
          const slotW = width / labels.length;
          const barW = Math.min(40, slotW - 18);
          const x = i * slotW + (slotW - barW) / 2;
          const y = 145 - barH;
          return (
            <g key={labels[i]}>
              <rect x={x} y={y} width={barW} height={Math.max(2, barH)} rx={5} fill={barColor}>
                <title>
                  {labels[i]}: {val.toLocaleString()} {unit}
                </title>
              </rect>
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-[var(--mu)] text-[10px] font-mono"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toLocaleString()}
              </text>
              <text x={x + barW / 2} y={168} textAnchor="middle" className="fill-[var(--mu)] text-[10px]">
                {labels[i]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function LineTrendChart({
  labels,
  values,
  unit = 'kg',
}: {
  labels: string[];
  values: number[];
  unit?: string;
}) {
  if (!labels.length) {
    return <p className="text-sm text-[var(--mu)] py-6 text-center">No trend data available.</p>;
  }
  const max = Math.max(...values, 1);
  const width = 440;
  const stepX = labels.length > 1 ? (width - 60) / (labels.length - 1) : 0;
  const points = values.map((v, i) => {
    const x = labels.length > 1 ? 30 + i * stepX : width / 2;
    const y = 140 - (v / max) * 108;
    return { x, y, v, label: labels[i] };
  });
  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} 180`} className="w-full min-w-[320px]" role="img" aria-label="Trend line chart">
        {points.length > 1 && (
          <polyline points={polyline} fill="none" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
        )}
        {points.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r="5" fill="#22c55e" stroke="#ffffff" strokeWidth="2">
              <title>
                {p.label}: {p.v.toLocaleString()} {unit}
              </title>
            </circle>
            <text x={p.x} y={p.y - 10} textAnchor="middle" className="fill-[var(--mu)] text-[10px] font-mono">
              {p.v >= 1000 ? `${(p.v / 1000).toFixed(1)}t` : `${p.v}`}
            </text>
            <text x={p.x} y={165} textAnchor="middle" className="fill-[var(--mu)] text-[11px]">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function HealthDistributionBar({
  healthy,
  unhealthy,
  dead,
}: {
  healthy: number;
  unhealthy: number;
  dead: number;
}) {
  const total = healthy + unhealthy + dead || 1;
  return (
    <div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--g1)]">
        <div style={{ width: `${(healthy / total) * 100}%` }} className="bg-[#22c55e]" />
        <div style={{ width: `${(unhealthy / total) * 100}%` }} className="bg-[#f59e0b]" />
        <div style={{ width: `${(dead / total) * 100}%` }} className="bg-[#dc2626]" />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[var(--mu)] tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
          Healthy: <strong className="text-[var(--tx)]">{healthy.toLocaleString()}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
          Unhealthy: <strong className="text-[var(--tx)]">{unhealthy.toLocaleString()}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
          Dead: <strong className="text-[var(--tx)]">{dead.toLocaleString()}</strong>
        </span>
      </div>
    </div>
  );
}
