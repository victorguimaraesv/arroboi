import type { CountryCode, LocationFilter, LotCategory, PricePoint } from '../types';
import { CATEGORY_LABEL } from '../data/categories';

export interface PriceSeries {
  key: string;
  category: LotCategory;
  label: string;
  place: string;
  country: CountryCode;
  state: string;
  points: PricePoint[];
  sample: number;
}

/**
 * Séries de `price_history` (categoria + praça) para o gráfico do feed.
 * A praça do usuário vem primeiro; o desempate é a amostra maior.
 * Séries com menos de 2 meses são descartadas — nada de curva inventada.
 */
export function buildPriceSeries(
  history: PricePoint[],
  location: LocationFilter,
  limit = 4,
): PriceSeries[] {
  const groups = new Map<string, PricePoint[]>();
  for (const point of history) {
    const key = `${point.country_code}:${point.state}:${point.category}`;
    groups.set(key, [...(groups.get(key) ?? []), point]);
  }

  return [...groups.entries()]
    .map(([key, rows]) => {
      const points = [...rows].sort((a, b) => a.month.localeCompare(b.month));
      const last = points[points.length - 1];
      return {
        key,
        category: last.category,
        label: CATEGORY_LABEL[last.category] ?? last.category,
        place: `${last.state} · ${last.country_code}`,
        country: last.country_code,
        state: last.state,
        points,
        sample: points.reduce((total, point) => total + point.sample_size, 0),
      };
    })
    .filter((series) => series.points.length >= 2)
    .sort((a, b) => {
      // Praça do usuário primeiro; com escopo "todos", o Brasil vem antes do PY.
      const weight = (series: PriceSeries) =>
        series.country === location.country
          ? 2
          : location.country === 'ALL' && series.country === 'BR'
            ? 1
            : 0;
      const countryMatch = weight(b) - weight(a);
      if (countryMatch !== 0) return countryMatch;
      const stateMatch = Number(b.state === location.state) - Number(a.state === location.state);
      if (stateMatch !== 0) return stateMatch;
      return b.sample - a.sample;
    })
    .slice(0, limit);
}
