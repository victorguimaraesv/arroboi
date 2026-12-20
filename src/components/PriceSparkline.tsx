import type { PricePoint } from '../types';
import { formatMoney } from '../lib/format';

export function PriceSparkline({
  points,
  height = 72,
}: {
  points: PricePoint[];
  height?: number;
}) {
  if (points.length < 2) {
    return (
      <div className="flex h-[72px] items-center justify-center rounded-lg border border-line text-[10.5px] text-faint">
        Sem histórico suficiente para esta praça.
      </div>
    );
  }

  const values = points.map((point) => point.avg_price_brl);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 300;
  const pad = 6;
  const stepX = (width - pad * 2) / (values.length - 1);
  const coords = values.map((value, index) => {
    const x = pad + index * stepX;
    const y = pad + (height - pad * 2) * (1 - (value - min) / range);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = points[points.length - 1];
  const first = points[0];
  const delta = ((last.avg_price_brl - first.avg_price_brl) / first.avg_price_brl) * 100;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[72px] w-full"
        role="img"
        aria-label={`Histórico de preços médios: ${points.length} meses`}
      >
        <polyline
          points={coords.join(' ')}
          fill="none"
          stroke="var(--text)"
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <polyline
          points={`${pad},${height - pad} ${coords.join(' ')} ${width - pad},${height - pad}`}
          fill="var(--text)"
          opacity="0.07"
          stroke="none"
        />
        <circle
          cx={width - pad}
          cy={Number(coords[coords.length - 1].split(',')[1])}
          r="2.6"
          fill="var(--text)"
        />
      </svg>
      <div className="mt-1 flex items-center justify-between text-[9.5px] text-faint">
        <span>{first.month}</span>
        <span className={delta >= 0 ? 'text-ink' : 'text-muted'}>
          {delta >= 0 ? '+' : ''}
          {delta.toFixed(1)}% • média {formatMoney(last.avg_price_brl, 'BRL')}
        </span>
        <span>{last.month}</span>
      </div>
    </div>
  );
}

export function Avatar({
  name,
  size = 36,
  country,
}: {
  name: string;
  size?: number;
  country?: 'BR' | 'PY';
}) {
  const initials = name
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter((part) => part.length > 1)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return (
    <span
      className="relative flex shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-2 font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      aria-hidden="true"
    >
      {initials || 'A'}
      {country ? (
        <span className="absolute -bottom-1 -right-1 rounded border border-line bg-app px-0.5 text-[7px]">
          {country}
        </span>
      ) : null}
    </span>
  );
}
