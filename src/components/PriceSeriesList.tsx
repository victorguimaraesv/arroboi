import type { LocationFilter, PricePoint } from '../types';
import type { PriceHistorySource } from '../lib/store';
import { PriceSparkline } from './PriceSparkline';
import { formatMoney, formatNumber } from '../lib/format';
import {
  buildPriceSeries,
  monthLabel,
  priceLockLabel,
  priceUnitOf,
  summarizeSeries,
  PRICE_PERIODS,
  type PricePeriod,
} from '../lib/prices';

/**
 * Lista completa das séries de preço da praça: uma linha por
 * (país · estado · categoria · moeda), com último mês, média do período,
 * variação, amostra e o mesmo sparkline do painel. Serve à aba
 * "Cotações / Gráfico" do Mais, onde o usuário vê todos os valores de uma vez.
 */
export function PriceSeriesList({
  history,
  location,
  source = 'referencia',
  period = '12m',
  limit = 16,
}: {
  history: PricePoint[];
  location: LocationFilter;
  source?: PriceHistorySource;
  period?: PricePeriod;
  limit?: number;
}) {
  const series = buildPriceSeries(history, location, limit);
  const isReal = source === 'remoto';
  const periodLabel = PRICE_PERIODS.find((item) => item.key === period)?.label ?? '12M';

  if (series.length === 0) {
    return (
      <section className="card mt-3 p-3" aria-label="Séries de preços">
        <p className="text-[12px] font-semibold">Todas as séries de preço</p>
        <p className="mt-1 rounded-lg border border-dashed border-line px-3 py-3 text-center text-[10.5px] leading-relaxed text-muted">
          Sem série de preço para esta praça ainda. Troque a praça e o país no topo do app.
        </p>
      </section>
    );
  }

  return (
    <section className="card mt-3 p-3" aria-label="Séries de preços">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold">Todas as séries de preço</p>
          <p className="mt-0.5 text-[9px] text-muted">
            {series.length} {series.length === 1 ? 'série' : 'séries'} • média dos anúncios •{' '}
            {isReal ? 'histórico de mercado' : 'série de referência (estimativa)'}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line px-1.5 py-[2px] text-[8.5px] font-semibold uppercase tracking-wide text-muted">
          {periodLabel}
        </span>
      </div>

      <ul className="mt-2 space-y-2">
        {series.map((item) => {
          const summary = summarizeSeries(item, period);
          const unit = priceUnitOf(item.category);
          const lock = priceLockLabel(item.currency, unit);
          const basis = item.currency === 'BRL' ? 'brl' : 'local';
          const last = item.points[item.points.length - 1];
          const lastValue = basis === 'brl' ? last.avg_price_brl : last.avg_price_local;
          const average = summary
            ? basis === 'brl'
              ? summary.averageBrl
              : summary.averageLocal
            : lastValue;
          const unitShort = unit === 'arroba' ? '@' : unit === 'dose' ? 'dose' : 'cab.';
          return (
            <li key={item.key} className="rounded-xl border border-line px-2.5 py-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-semibold leading-tight">
                    {item.label}
                  </p>
                  <p className="text-[9px] text-muted">{item.place}</p>
                </div>
                <span className="shrink-0 rounded-full border border-line px-1.5 py-[1px] text-[8.5px] font-semibold uppercase tracking-wide text-ink">
                  {lock}
                </span>
              </div>

              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                <div>
                  <p className="text-[8px] uppercase tracking-wide text-faint">
                    {monthLabel(last.month)}
                  </p>
                  <p className="text-[11px] font-semibold">
                    {formatMoney(lastValue, item.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] uppercase tracking-wide text-faint">
                    Média {periodLabel}
                  </p>
                  <p className="text-[11px] font-semibold">
                    {formatMoney(average, item.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] uppercase tracking-wide text-faint">No período</p>
                  <p className="text-[11px] font-semibold">
                    {summary
                      ? `${summary.deltaPercent > 0 ? '+' : ''}${summary.deltaPercent.toFixed(1)}%`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="mt-1.5">
                <PriceSparkline
                  points={item.points}
                  height={52}
                  average={average}
                  unitLabel={unitShort}
                  currency={item.currency}
                  basis={basis}
                />
              </div>

              <p className="mt-0.5 text-[8.5px] text-faint">
                amostra {formatNumber(item.sample)} {item.sample === 1 ? 'lote' : 'lotes'} em{' '}
                {item.points.length} meses
              </p>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 text-[8.5px] leading-relaxed text-faint">
        Média mensal dos anúncios do Arroboi, agrupada por país, estado, categoria e moeda — nunca
        é cotação oficial, bolsa ou preço em tempo real.
      </p>
    </section>
  );
}
