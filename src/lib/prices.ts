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

export type PricePeriod = '3m' | '6m' | '12m';
export type PriceRegion = 'ALL' | CountryCode;

export const PRICE_PERIODS: { key: PricePeriod; months: number; label: string }[] = [
  { key: '3m', months: 3, label: '3M' },
  { key: '6m', months: 6, label: '6M' },
  { key: '12m', months: 12, label: '12M' },
];

export const PRICE_REGIONS: { key: PriceRegion; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'BR', label: 'Brasil' },
  { key: 'PY', label: 'Paraguai' },
];

export function monthsFor(period: PricePeriod): number {
  return PRICE_PERIODS.find((item) => item.key === period)?.months ?? 12;
}

const weightOf = (point: PricePoint) => (point.sample_size > 0 ? point.sample_size : 1);

function weightedAverage(points: PricePoint[], field: 'avg_price_brl' | 'avg_price_local'): number {
  const totalWeight = points.reduce((sum, point) => sum + weightOf(point), 0);
  if (!totalWeight) return 0;
  const total = points.reduce((sum, point) => sum + point[field] * weightOf(point), 0);
  return Math.round((total / totalWeight) * 100) / 100;
}

/** Junta vários estados do mesmo país no mesmo mês (média ponderada pela amostra). */
export function aggregateByMonth(points: PricePoint[]): PricePoint[] {
  const groups = new Map<string, PricePoint[]>();
  for (const point of points) {
    groups.set(point.month, [...(groups.get(point.month) ?? []), point]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, rows]) => ({
      ...rows[0],
      month,
      avg_price_brl: weightedAverage(rows, 'avg_price_brl'),
      avg_price_local: weightedAverage(rows, 'avg_price_local'),
      sample_size: rows.reduce((sum, row) => sum + row.sample_size, 0),
    }));
}

export function filterRegion(history: PricePoint[], region: PriceRegion): PricePoint[] {
  return region === 'ALL' ? history : history.filter((point) => point.country_code === region);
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
  region: PriceRegion = 'ALL',
): PriceSeries[] {
  const groups = new Map<string, PricePoint[]>();
  for (const point of filterRegion(history, region)) {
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

/**
 * `price_history` não cobre todas as categorias (genética, leite, pequenos
 * lotes). Nesses casos usamos uma categoria vizinha e a UI diz que é
 * **referência** — nunca finge que é o preço daquele tipo de lote.
 */
const CATEGORY_REFERENCE: Partial<Record<LotCategory, LotCategory>> = {
  matriz: 'vaca_invernada',
  touro: 'novilho',
  touro_po: 'novilho',
  pequeno_lote: 'bezerro',
  leite: 'vaca_invernada',
};

export interface CategoryReference {
  category: LotCategory;
  /** `false` quando é a categoria exata do lote. */
  isFallback: boolean;
}

export function referenceCategoryFor(
  history: PricePoint[],
  category: LotCategory,
): CategoryReference | null {
  const available = new Set(history.map((point) => point.category));
  if (available.has(category)) return { category, isFallback: false };
  const fallback = CATEGORY_REFERENCE[category];
  if (fallback && available.has(fallback)) return { category: fallback, isFallback: true };
  return null;
}

/**
 * Série de uma região (BR ou PY) para a categoria do lote, juntando os estados
 * do país no mesmo mês. Sem 2 meses de histórico devolve `null`.
 */
export function buildCategorySeries(
  history: PricePoint[],
  category: LotCategory,
  region: CountryCode,
): PriceSeries | null {
  const reference = referenceCategoryFor(history, category);
  if (!reference) return null;
  const rows = history.filter(
    (point) => point.country_code === region && point.category === reference.category,
  );
  const points = aggregateByMonth(rows);
  if (points.length < 2) return null;

  return {
    key: `${region}:${reference.category}`,
    category: reference.category,
    label: CATEGORY_LABEL[reference.category] ?? reference.category,
    place: region === 'BR' ? 'Brasil' : 'Paraguai',
    country: region,
    state: rows[0]?.state ?? '',
    points,
    sample: rows.reduce((total, point) => total + point.sample_size, 0),
  };
}

export interface PriceSummary {
  points: PricePoint[];
  /** Média ponderada pela amostra no período (BRL e moeda local). */
  averageBrl: number;
  averageLocal: number;
  currency: PricePoint['currency'];
  /** Variação entre o primeiro e o último mês do período. */
  deltaPercent: number;
  months: number;
  sample: number;
  firstMonth: string;
  lastMonth: string;
}

/** Recorta o período e calcula média + variação. Menos de 2 meses = `null`. */
export function summarizeSeries(series: PriceSeries, period: PricePeriod): PriceSummary | null {
  const points = series.points.slice(-monthsFor(period));
  if (points.length < 2) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const deltaPercent =
    first.avg_price_brl > 0
      ? ((last.avg_price_brl - first.avg_price_brl) / first.avg_price_brl) * 100
      : 0;

  return {
    points,
    averageBrl: weightedAverage(points, 'avg_price_brl'),
    averageLocal: weightedAverage(points, 'avg_price_local'),
    currency: last.currency,
    deltaPercent,
    months: points.length,
    sample: points.reduce((total, point) => total + point.sample_size, 0),
    firstMonth: first.month,
    lastMonth: last.month,
  };
}

/** `2026-12` → `dez/26`. */
export function monthLabel(month: string): string {
  const [year, value] = month.split('-');
  const names = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const index = Number(value) - 1;
  if (!year || index < 0 || index > 11) return month;
  return `${names[index]}/${year.slice(2)}`;
}

