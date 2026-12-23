import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { LocationFilter, PricePoint } from '../types';
import { PriceSparkline } from './PriceSparkline';
import { SegmentedTabs } from './SegmentedTabs';
import { formatMoney, formatNumber } from '../lib/format';
import {
  PRICE_PERIODS,
  PRICE_REGIONS,
  buildPriceSeries,
  monthLabel,
  summarizeSeries,
  type PricePeriod,
  type PriceRegion,
} from '../lib/prices';

/**
 * Cotações do feed (`price_history`): período 3M/6M/12M, filtro Brasil/Paraguai,
 * média do período e comparativo com a média geral da região escolhida.
 * Sem dados suficientes (Supabase vazio/erro) o bloco simplesmente não aparece:
 * nada de curva inventada.
 */
export function PriceBoard({
  history,
  location,
  heading = 'Cotações da pecuária',
}: {
  history: PricePoint[];
  location: LocationFilter;
  heading?: string;
}) {
  const [period, setPeriod] = useState<PricePeriod>('12m');
  const [region, setRegion] = useState<PriceRegion>(
    location.country === 'BR' || location.country === 'PY' ? location.country : 'ALL',
  );
  const [selected, setSelected] = useState<string | null>(null);

  const series = useMemo(
    () => buildPriceSeries(history, location, 6, region),
    [history, location, region],
  );

  if (history.length === 0 || (series.length === 0 && region === 'ALL')) return null;

  const active = series.find((item) => item.key === selected) ?? series[0];
  const summary = active ? summarizeSeries(active, period) : null;

  return (
    <section id="cotacoes" className="card mt-3 scroll-mt-3 p-3" aria-label="Cotações da pecuária">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold">{heading}</p>
          <p className="mt-0.5 text-[9px] text-faint">
            Histórico mensal • média por cabeça nos anúncios
          </p>
        </div>
        <Link to="/noticias" className="text-[9.5px] underline underline-offset-2">
          Mercado
        </Link>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          label="Região"
          value={region}
          onChange={(next) => {
            setRegion(next);
            setSelected(null);
          }}
          options={PRICE_REGIONS}
        />
        <SegmentedTabs
          label="Período"
          value={period}
          onChange={setPeriod}
          options={PRICE_PERIODS.map((item) => ({ key: item.key, label: item.label }))}
        />
      </div>

      {active && summary ? (
        <>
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
            <PriceSparkline points={summary.points} average={summary.averageBrl} />
          </div>

          <div className="mt-1 grid grid-cols-3 gap-1.5">
            <div className="rounded-lg border border-line px-2 py-1.5">
              <p className="label">Média {PRICE_PERIODS.find((p) => p.key === period)?.label}</p>
              <p className="text-[11.5px] font-semibold">{formatMoney(summary.averageBrl, 'BRL')}</p>
            </div>
            <div className="rounded-lg border border-line px-2 py-1.5">
              <p className="label">Variação</p>
              <p className="text-[11.5px] font-semibold">
                {summary.deltaPercent > 0 ? '+' : ''}
                {summary.deltaPercent.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-lg border border-line px-2 py-1.5">
              <p className="label">Amostra</p>
              <p className="text-[11.5px] font-semibold">{formatNumber(summary.sample)}</p>
            </div>
          </div>

          <p className="mt-1.5 text-[9px] leading-relaxed text-faint">
            {active.label} em {active.place} • {monthLabel(summary.firstMonth)}–
            {monthLabel(summary.lastMonth)}. Tracejado: média do período.
          </p>
        </>
      ) : (
        <p className="mt-2 rounded-lg border border-dashed border-line px-3 py-3 text-center text-[10.5px] leading-relaxed text-faint">
          Sem histórico suficiente para esta região e período. Escolha outra região ou 12M.
        </p>
      )}

      <p className="mt-1 text-[8.5px] leading-relaxed text-faint">
        Histórico de preços médios dos anúncios do Arroboi, só para comparação — não é cotação
        oficial nem preço em tempo real.
      </p>
    </section>
  );
}

