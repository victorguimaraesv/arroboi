import { useMemo } from 'react';
import type { CountryCode, LotCategory, PricePoint } from '../types';
import { formatMoney } from '../lib/format';
import { buildCategorySeries, referenceCategoryFor, summarizeSeries } from '../lib/prices';

/**
 * Mini-referência de preço dentro do card do lote: uma linha com a média de 12
 * meses da região do lote. Sem série suficiente não renderiza nada (o card do
 * feed nunca mostra dado inventado nem estado de erro).
 */
export function PriceReference({
  history,
  category,
  region,
}: {
  history: PricePoint[];
  category: LotCategory;
  region: CountryCode;
}) {
  const summary = useMemo(() => {
    const series = buildCategorySeries(history, category, region);
    return series ? summarizeSeries(series, '12m') : null;
  }, [history, category, region]);
  const reference = useMemo(() => referenceCategoryFor(history, category), [history, category]);

  if (!summary || !reference) return null;

  return (
    <p className="px-3 pt-1 text-[9.5px] text-faint">
      Ref. {region} (12M{reference.isFallback ? ', categoria vizinha' : ''}): média{' '}
      <span className="font-semibold text-muted">{formatMoney(summary.averageBrl, 'BRL')}</span>{' '}
      por cabeça • {summary.deltaPercent > 0 ? '+' : ''}
      {summary.deltaPercent.toFixed(1)}% no período
    </p>
  );
}
