import { useMemo, useState } from 'react';
import type { CountryCode, LotCategory, PricePoint } from '../types';
import { PriceSparkline } from './PriceSparkline';
import { SegmentedTabs } from './SegmentedTabs';
import { formatMoney, formatNumber } from '../lib/format';
import type { PriceHistorySource } from '../lib/store';
import {
  PRICE_PERIODS,
  buildCategorySeries,
  monthLabel,
  priceLockLabel,
  priceUnitOf,
  referenceCategoryFor,
  summarizeSeries,
  usdFromBrl,
  type PricePeriod,
} from '../lib/prices';
import { CATEGORY_LABEL } from '../data/categories';

const REGION_LABEL: Record<CountryCode, string> = { BR: 'Brasil', PY: 'Paraguai' };

/**
 * Histórico + média por região para UMA categoria (ex.: dentro do lote).
 * A região do lote abre selecionada; o outro país entra como comparativo
 * tracejado. Sem `price_history` (Supabase vazio/erro) mostra um estado vazio
 * honesto — nada de curva inventada e nada rotulado como "tempo real".
 */
export function PriceChartPanel({
  history,
  category,
  lotRegion,
  compact = false,
  source = 'referencia',
}: {
  history: PricePoint[];
  category: LotCategory;
  lotRegion: CountryCode;
  compact?: boolean;
  /** `remoto` = histórico real do Supabase; `referencia` = série de referência embutida. */
  source?: PriceHistorySource;
}) {
  const [period, setPeriod] = useState<PricePeriod>('12m');
  const [region, setRegion] = useState<CountryCode>(lotRegion);
  const other: CountryCode = region === 'BR' ? 'PY' : 'BR';

  const reference = useMemo(() => referenceCategoryFor(history, category), [history, category]);
  const main = useMemo(
    () => buildCategorySeries(history, category, region),
    [history, category, region],
  );
  const otherSeries = useMemo(
    () => buildCategorySeries(history, category, other),
    [history, category, other],
  );
  const summary = main ? summarizeSeries(main, period) : null;
  const otherSummary = otherSeries ? summarizeSeries(otherSeries, period) : null;

  if (!reference) {
    return (
      <p className="rounded-lg border border-dashed border-line px-3 py-3 text-center text-[10.5px] leading-relaxed text-faint">
        Ainda não há histórico de preços para {CATEGORY_LABEL[category] ?? 'esta categoria'}. A
        referência aparece aqui assim que houver dados de mercado.
      </p>
    );
  }

  const versus =
    summary && otherSummary && summary.averageBrl > 0
      ? ((otherSummary.averageBrl - summary.averageBrl) / summary.averageBrl) * 100
      : null;
  const unit = priceUnitOf(reference.category);
  const lock = priceLockLabel('BRL', unit);
  const unitShort = unit === 'arroba' ? '@' : unit === 'dose' ? 'dose' : 'cab.';
  const isReal = source === 'remoto';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          label="Região do histórico"
          value={region}
          onChange={setRegion}
          options={(['BR', 'PY'] as CountryCode[]).map((item) => ({
            key: item,
            label: item === lotRegion ? `${item} • região do lote` : item,
          }))}
        />
        <SegmentedTabs
          label="Período"
          value={period}
          onChange={setPeriod}
          options={PRICE_PERIODS.map((item) => ({ key: item.key, label: item.label }))}
        />
      </div>

      <div className="mt-2">
        {summary ? (
          <>
            <PriceSparkline
              points={summary.points}
              average={summary.averageBrl}
              compare={otherSummary?.points}
              height={compact ? 56 : 72}
              unitLabel={unitShort}
              currency="BRL"
              basis="brl"
            />
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <div className="rounded-lg border border-line px-2 py-1.5">
                <p className="label">
                  Média {REGION_LABEL[region]} ({lock})
                </p>
                <p className="text-[12px] font-semibold">
                  {formatMoney(summary.averageBrl, 'BRL')}
                </p>
                {unit === 'arroba' ? (
                  <p className="text-[8.5px] text-faint">
                    ≈ US$ {usdFromBrl(summary.averageBrl).toFixed(2)}/@ (câmbio ref.)
                  </p>
                ) : null}
                {summary.deltaVsPreviousPercent !== null ? (
                  <p className="text-[9px] text-faint">
                    vs. período anterior {summary.deltaVsPreviousPercent > 0 ? '+' : ''}
                    {summary.deltaVsPreviousPercent.toFixed(1)}%
                  </p>
                ) : null}
                <p className="text-[9px] text-faint">
                  {summary.months} meses • {monthLabel(summary.firstMonth)}–
                  {monthLabel(summary.lastMonth)}
                </p>
              </div>
              <div className="rounded-lg border border-dashed border-line px-2 py-1.5">
                <p className="label">Média {REGION_LABEL[other]}</p>
                <p className="text-[12px] font-semibold">
                  {otherSummary ? formatMoney(otherSummary.averageBrl, 'BRL') : '—'}
                </p>
                <p className="text-[9px] text-faint">
                  {versus === null
                    ? 'sem série suficiente'
                    : `${versus > 0 ? '+' : ''}${versus.toFixed(1)}% vs ${region}`}
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-line px-3 py-3 text-center text-[10.5px] leading-relaxed text-faint">
            Sem histórico suficiente para {REGION_LABEL[region]} neste período. Troque a região ou
            use 12M.
          </p>
        )}
      </div>

      <p className="mt-1.5 text-[9px] leading-relaxed text-faint">
        {reference.isFallback
          ? `Referência: ${CATEGORY_LABEL[reference.category]} (sem série própria para ${
              CATEGORY_LABEL[category] ?? 'esta categoria'
            }). `
          : ''}
        {isReal ? 'Histórico de mercado' : 'Série de referência (estimativa)'} — média mensal em
        R$ ({lock})
        {unit === 'arroba' ? ' da arroba' : unit === 'dose' ? ' da dose' : ' por cabeça'} nos anúncios
        do Arroboi
        {summary ? ` (${formatNumber(summary.sample)} no período)` : ''}. Pontilhado: média{' '}
        {REGION_LABEL[other]}. Não é cotação oficial nem preço em tempo real.
      </p>
    </div>
  );
}
