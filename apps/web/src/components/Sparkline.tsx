interface SparklineProps {
  data: number[];
  positive?: boolean;
  height?: number;
  className?: string;
}

export function Sparkline({ data, positive = true, height = 42, className = '' }: SparklineProps) {
  if (data.length < 2) {
    return <div style={{ height }} className={className} />;
  }

  const width = 140;
  const pad = 4;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = Math.max(1, max - min);

  const points = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / range) * (height - pad * 2);
    return { x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

  const stroke = positive ? '#34d399' : '#fb7185';
  const gradId = `spark-${positive ? 'up' : 'dn'}-${data.length}-${Math.round(data[data.length - 1])}`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full overflow-visible ${className}`}
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.4" fill={stroke} />
      <circle cx={last.x} cy={last.y} r="7" fill={stroke} fillOpacity="0.22" />
    </svg>
  );
}
