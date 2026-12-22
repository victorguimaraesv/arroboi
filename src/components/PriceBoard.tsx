import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { LocationFilter, PricePoint } from '../types';
import { PriceSparkline } from './PriceSparkline';
import { formatMoney, formatNumber } from '../lib/format';
import { buildPriceSeries } from '../lib/prices';

/**
 * Histórico de valores (`price_history`) dentro do feed: uma série por
 * categoria + praça, com o gráfico de 12 meses do `PriceSparkline`.
 * Sem dados suficientes o bloco não é renderizado.
 */
export function PriceBoard({
  history,
  location,
}: {
  history: PricePoint[];
  location: LocationFilter;
}) {
  const series = useMemo(() => buildPriceSeries(history, location), [history, location]);
  const [selected, setSelected] = useState<string | null>(null);

  if (series.length === 0) return null;

  const active = series.find((item) => item.key === selected) ?? series[0];
  const last = active.points[active.points.length - 1];

  return (
    <section className="card mt-3 p-3" aria-label="Cotações da pecuária">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold">Cotações da pecuária</p>
          <p className="mt-0.5 text-[9px] text-faint">12 meses • média por cabeça</p>
        </div>
        <Link to="/noticias" className="text-[9.5px] underline underline-offset-2">
          Mercado
        </Link>
      </div>

      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {series.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSelected(item.key)}
            aria-pressed={item.key === active.key}
            className={`chip text-[10px] ${item.key === active.key ? 'chip-active' : ''}`}
          >
            {item.label}
            <span className="text-[8.5px] opacity-70">{item.place}</span>
          </button>
        ))}
      </div>

      <div className="mt-1.5">
        <PriceSparkline points={active.points} />
      </div>

      <p className="mt-0.5 text-[9px] leading-relaxed text-faint">
        {active.label} em {active.place} • {formatMoney(last.avg_price_brl, 'BRL')} por cabeça •{' '}
        {formatNumber(active.sample)} anúncios na amostra
      </p>
      <p className="mt-1 text-[8.5px] leading-relaxed text-faint">
        Média dos anúncios do Arroboi para comparação — não é cotação oficial de mercado.
      </p>
    </section>
  );
}
