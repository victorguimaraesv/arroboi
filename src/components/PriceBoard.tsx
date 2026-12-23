import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { LocationFilter, PricePoint } from '../types';
import { PriceSparkline } from './PriceSparkline';
import { SegmentedTabs } from './SegmentedTabs';
import { formatMoney, formatNumber } from '../lib/format';
import type { PriceHistorySource } from '../lib/store';
import {
  MARKET_GROUPS,
  PRICE_PERIODS,
  PRICE_REGIONS,
  PRICE_UNIT_LABEL,
  buildMarketSeries,
  monthLabel,
  priceUnitOf,
  summarizeSeries,
  usdFromBrl,
  type MarketGroupKey,
  type PricePeriod,
  type PriceRegion,
} from '../lib/prices';

/**
 * Painel de cotações do feed (`price_history`): blocos de mercado (gado de
 * corte, leiteira, matrizes, genética/reprodução), período 3M/6M/12M, filtro
 * Brasil/Paraguai, média do período e comparativo com a região escolhida.
 *
 * O selo diz de onde vem a série: `Histórico real` (linhas de
 * `public.price_history`) ou `Série de referência (demo)` (série embutida no
 * app enquanto a tabela está vazia). Nunca é rotulado como cotação ao vivo.
 */
export function PriceBoard({
  history,
  location,
  heading = 'Cotações da pecuária',
  source = 'referencia',
}: {
  history: PricePoint[];
  location: LocationFilter;
  heading?: string;
  /** `remoto` = histórico real do Supabase; `referencia` = série demo embutida. */
  source?: PriceHistorySource;
}) {
  const [group, setGroup] = useState<MarketGroupKey>('corte');
  const [period, setPeriod] = useState<PricePeriod>('12m');
  const [region, setRegion] = useState<PriceRegion>(
    location.country === 'BR' || location.country === 'PY' ? location.country : 'ALL',
  );
  const [selected, setSelected] = useState<string | null>(null);

  const series = useMemo(
    () => buildMarketSeries(history, location, group, 6, region),
    [history, location, group, region],
  );

  if (history.length === 0) return null;

  const groupMeta = MARKET_GROUPS.find((item) => item.key === group) ?? MARKET_GROUPS[0];
  const active = series.find((item) => item.key === selected) ?? series[0];
  const summary = active ? summarizeSeries(active, period) : null;
  const unit = active ? priceUnitOf(active.category) : 'cabeca';
  const isReal = source === 'remoto';

  return (
    <section id="cotacoes" className="card mt-3 scroll-mt-3 p-3" aria-label="Cotações da pecuária">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold">{heading}</p>
          <p className="mt-0.5 text-[9px] text-faint">
            Histórico mensal • média dos anúncios • {isReal ? 'histórico real' : 'referência'}
          </p>
        </div>
        <Link to="/noticias" className="shrink-0 text-[9.5px] underline underline-offset-2">
          Mercado
        </Link>
      </div>

      <p
        className={
          isReal
            ? 'mt-2 inline-flex items-center gap-1 rounded-full border border-line-strong px-2 py-[3px] text-[8.5px] font-semibold uppercase tracking-wide text-ink'
            : 'mt-2 inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2 py-[3px] text-[8.5px] font-semibold uppercase tracking-wide text-muted'
        }
      >
        {isReal ? 'Histórico real (Supabase · price_history)' : 'Série de referência (demo)'}
      </p>

      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {MARKET_GROUPS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setGroup(item.key);
              setSelected(null);
            }}
            aria-pressed={item.key === group}
            className={`chip text-[10px] ${item.key === group ? 'chip-active' : ''}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="text-[9px] leading-relaxed text-faint">{groupMeta.hint}</p>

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
              <p className="label">
                Média {PRICE_PERIODS.find((p) => p.key === period)?.label} ({PRICE_UNIT_LABEL[unit]})
              </p>
              <p className="text-[11.5px] font-semibold">{formatMoney(summary.averageBrl, 'BRL')}</p>
              {unit === 'arroba' ? (
                <p className="text-[8.5px] text-faint">
                  ≈ US$ {usdFromBrl(summary.averageBrl).toFixed(2)}/@ (câmbio ref. 5,45)
                </p>
              ) : null}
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
          Sem série para {groupMeta.label.toLowerCase()} nesta região/período. Escolha outro bloco, outra
          região ou 12M.
        </p>
      )}

      <p className="mt-1 text-[8.5px] leading-relaxed text-faint">
        {isReal
          ? 'Média mensal dos anúncios do Arroboi registrada em price_history — só para comparação, não é cotação oficial nem preço em tempo real.'
          : 'Série de referência (demo) exibida enquanto price_history está vazia — não é cotação real, oficial ou em tempo real.'}
      </p>
    </section>
  );
}
