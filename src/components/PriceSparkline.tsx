import { useState } from 'react';
import type { CurrencyCode, PricePoint } from '../types';
import { formatMoney } from '../lib/format';

/**
 * Sparkline de área do histórico mensal.
 *
 * Além do traço e da média tracejada, desenha a faixa mín–máx e responde a
 * hover/toque: o ponto ativo mostra mês, valor e nº de amostras (`n`). Sem
 * `points` suficientes não inventa curva — mostra o aviso de histórico curto.
 */
export function PriceSparkline({
  points,
  height = 72,
  average,
  compare,
  unitLabel,
  currency,
  basis = 'brl',
}: {
  points: PricePoint[];
  height?: number;
  /** Média do período (na mesma base da série): linha horizontal tracejada. */
  average?: number;
  /** Série de comparação (ex.: outra região), em traço pontilhado. */
  compare?: PricePoint[];
  /** Unidade exibida no readout (ex.: `@`, `cab.`, `dose`). */
  unitLabel?: string;
  /** Moeda do readout/valores (padrão: BRL na base `brl`; moeda da praça na `local`). */
  currency?: CurrencyCode;
  /** `brl` = série convertida em reais (comparativo BR×PY); `local` = moeda da praça. */
  basis?: 'brl' | 'local';
}) {
  const [active, setActive] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-line text-[10.5px] text-faint"
        style={{ height }}
      >
        Sem histórico suficiente para esta praça.
      </div>
    );
  }

  const valueOf = (point: PricePoint) =>
    basis === 'local' ? point.avg_price_local : point.avg_price_brl;
  const moneyCurrency: CurrencyCode =
    currency ?? (basis === 'local' ? points[points.length - 1].currency : 'BRL');
  const values = points.map(valueOf);
  const compareValues = (compare ?? []).map(valueOf);
  // A escala considera as duas séries (e a média) para a comparação ser honesta.
  const scale = [...values, ...compareValues, ...(average ? [average] : [])];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const scaleMin = Math.min(...scale);
  const scaleMax = Math.max(...scale);
  const range = scaleMax - scaleMin || 1;
  const width = 300;
  const pad = 6;
  const project = (value: number) => pad + (height - pad * 2) * (1 - (value - scaleMin) / range);
  const stepX = (width - pad * 2) / (values.length - 1);
  const coords = values.map((value, index) => {
    const x = pad + index * stepX;
    return `${x.toFixed(1)},${project(value).toFixed(1)}`;
  });
  const compareStep =
    compareValues.length > 1 ? (width - pad * 2) / (compareValues.length - 1) : 0;
  const compareCoords = compareValues.map(
    (value, index) => `${(pad + index * compareStep).toFixed(1)},${project(value).toFixed(1)}`,
  );
  const averageY = average ? project(average) : null;
  const last = points[points.length - 1];
  const first = points[0];
  const index = active === null ? points.length - 1 : Math.min(Math.max(active, 0), points.length - 1);
  const activePoint = points[index];
  const activeX = pad + index * stepX;
  const activeY = project(valueOf(activePoint));

  const pick = (clientX: number, element: SVGSVGElement) => {
    const rect = element.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setActive(Math.round(ratio * (values.length - 1)));
  };

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full touch-none select-none"
          style={{ height }}
          role="img"
          aria-label={`Histórico de preços médios: ${points.length} meses, mínimo ${formatMoney(
            min,
            moneyCurrency,
          )} e máximo ${formatMoney(max, moneyCurrency)}`}
          onPointerMove={(event) => pick(event.clientX, event.currentTarget)}
          onPointerDown={(event) => pick(event.clientX, event.currentTarget)}
          onPointerLeave={() => setActive(null)}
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
          {/* Banda mín–máx do período. */}
          <line
            x1={pad}
            x2={width - pad}
            y1={project(max)}
            y2={project(max)}
            stroke="var(--text-faint)"
            strokeWidth="0.8"
            strokeDasharray="2 4"
          />
          <line
            x1={pad}
            x2={width - pad}
            y1={project(min)}
            y2={project(min)}
            stroke="var(--text-faint)"
            strokeWidth="0.8"
            strokeDasharray="2 4"
          />
          {compareCoords.length > 1 ? (
            <polyline
              points={compareCoords.join(' ')}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth="1.4"
              strokeDasharray="2 3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}
          {averageY !== null ? (
            <line
              x1={pad}
              x2={width - pad}
              y1={averageY}
              y2={averageY}
              stroke="var(--text-faint)"
              strokeWidth="1"
              strokeDasharray="5 4"
            />
          ) : null}
          {/* Ponto ativo (hover/toque) ou o último mês. */}
          <line
            x1={activeX}
            x2={activeX}
            y1={pad}
            y2={height - pad}
            stroke="var(--text-faint)"
            strokeWidth="0.8"
            opacity={active === null ? 0 : 0.6}
          />
          <circle cx={activeX} cy={activeY} r="2.8" fill="var(--text)" />
        </svg>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 text-[9.5px]">
        <span className="text-faint">{first.month}</span>
        <span className="truncate font-medium text-ink">
          {activePoint.month} · {formatMoney(valueOf(activePoint), moneyCurrency)}
          {unitLabel ? `/${unitLabel}` : ''} · n={activePoint.sample_size}
        </span>
        <span className="text-faint">{last.month}</span>
      </div>
      <div className="mt-0.5 flex items-center justify-between text-[9px] text-faint">
        <span>
          mín {formatMoney(min, moneyCurrency)} · máx {formatMoney(max, moneyCurrency)}
        </span>
        <span>toque/arraste para ver cada mês</span>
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
