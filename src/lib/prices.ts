import type {
  CountryCode,
  CurrencyCode,
  LocationFilter,
  LotCategory,
  PricePoint,
} from '../types';
import { CATEGORY_LABEL } from '../data/categories';

export interface PriceSeries {
  key: string;
  category: LotCategory;
  label: string;
  place: string;
  country: CountryCode;
  state: string;
  /** Moeda da série: uma curva nunca mistura BRL/USD/PYG. */
  currency: CurrencyCode;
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

/**
 * Blocos de mercado do painel de cotações. Cada bloco agrupa categorias de
 * `price_history`; a série continua extensível — incluir uma categoria nova
 * aqui já a coloca no seletor do painel.
 */
export type MarketGroupKey = 'corte' | 'leiteira' | 'matrizes' | 'genetica';

export interface MarketGroup {
  key: MarketGroupKey;
  label: string;
  hint: string;
  categories: LotCategory[];
}

export const MARKET_GROUPS: MarketGroup[] = [
  {
    key: 'corte',
    label: 'Gado de corte',
    hint: 'Arroba (R$/@) no Brasil e referência em US$/@ no Paraguai',
    categories: ['boi_gordo', 'novilho', 'desmama', 'bezerro', 'confinamento', 'pequeno_lote'],
  },
  {
    key: 'leiteira',
    label: 'Leiteira',
    hint: 'Vaca/novilha leiteira (valor por cabeça)',
    categories: ['leite'],
  },
  {
    key: 'matrizes',
    label: 'Matrizes',
    hint: 'Matrizes e recria',
    categories: ['matriz', 'novilha', 'vaca_invernada'],
  },
  {
    key: 'genetica',
    label: 'Genética & Reprodução',
    hint: 'Sêmen (R$/dose) vs reprodutor/touro (R$/cab.)',
    categories: ['semen', 'touro', 'touro_po'],
  },
];

/** Unidade de um ponto de `price_history`, derivada da categoria. */
export type PriceUnit = 'arroba' | 'cabeca' | 'dose';

export const PRICE_UNIT_LABEL: Record<PriceUnit, string> = {
  arroba: 'R$/@',
  cabeca: 'R$/cab.',
  dose: 'R$/dose',
};

export function priceUnitOf(category: LotCategory): PriceUnit {
  if (category === 'boi_gordo') return 'arroba';
  if (category === 'semen') return 'dose';
  return 'cabeca';
}

/**
 * Trava de unidade × moeda (`R$/@`, `R$/cab`, `USD/cab`, `PYG/cab`, ...).
 * Exibida junto ao gráfico e aos cards de resumo para o leitor saber exatamente
 * o que a série mede — séries de moedas/unidades diferentes nunca são somadas
 * na mesma curva (ver chave de série em `buildPriceSeries`).
 */
export const PRICE_LOCK_LABEL: Record<CurrencyCode, Record<PriceUnit, string>> = {
  BRL: { arroba: 'R$/@', cabeca: 'R$/cab', dose: 'R$/dose' },
  USD: { arroba: 'USD/@', cabeca: 'USD/cab', dose: 'USD/dose' },
  PYG: { arroba: 'PYG/@', cabeca: 'PYG/cab', dose: 'PYG/dose' },
};

export function priceLockLabel(currency: CurrencyCode | undefined, unit: PriceUnit): string {
  const code = currency ?? 'BRL';
  return PRICE_LOCK_LABEL[code]?.[unit] ?? `${code}/${unit}`;
}

/** Câmbio de referência usado só para converter o eixo em US$ (não é cotação). */
export const USD_BRL_REFERENCE = 5.45;

export function usdFromBrl(valueBrl: number): number {
  return Math.round((valueBrl / USD_BRL_REFERENCE) * 100) / 100;
}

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
    // Moeda entra na chave: BRL, USD e PYG nunca caem na mesma curva.
    const key = `${point.country_code}:${point.state}:${point.category}:${point.currency}`;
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
        currency: last.currency,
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

/** Grupo de mercado de uma categoria (null quando ela não está em nenhum bloco). */
export function marketGroupOf(category: LotCategory): MarketGroupKey | null {
  const group = MARKET_GROUPS.find((item) => item.categories.includes(category));
  return group?.key ?? null;
}

/**
 * Séries de um bloco de mercado (corte, leiteira, matrizes, genética).
 * Reaproveita `buildPriceSeries`: mesma ordenação, mesmo corte mínimo de 2 meses.
 */
export function buildMarketSeries(
  history: PricePoint[],
  location: LocationFilter,
  group: MarketGroupKey,
  limit = 6,
  region: PriceRegion = 'ALL',
): PriceSeries[] {
  const categories = new Set(
    MARKET_GROUPS.find((item) => item.key === group)?.categories ?? [],
  );
  return buildPriceSeries(
    history.filter((point) => categories.has(point.category)),
    location,
    limit,
    region,
  );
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
  const allRows = history.filter(
    (point) => point.country_code === region && point.category === reference.category,
  );
  if (!allRows.length) return null;
  // Uma série por moeda: escolhe a dominante (amostra; empate = mês mais recente)
  // para BRL/USD/PYG nunca se somarem na mesma média.
  const byCurrency = new Map<CurrencyCode, PricePoint[]>();
  for (const point of allRows) {
    byCurrency.set(point.currency, [...(byCurrency.get(point.currency) ?? []), point]);
  }
  const rows = [...byCurrency.values()]
    .map((group) => [...group].sort((a, b) => a.month.localeCompare(b.month)))
    .sort((a, b) => {
      const sampleA = a.reduce((total, point) => total + point.sample_size, 0);
      const sampleB = b.reduce((total, point) => total + point.sample_size, 0);
      if (sampleB !== sampleA) return sampleB - sampleA;
      return (b[b.length - 1]?.month ?? '').localeCompare(a[a.length - 1]?.month ?? '');
    })[0];
  const points = aggregateByMonth(rows);
  if (points.length < 2) return null;

  return {
    key: `${region}:${reference.category}:${rows[rows.length - 1].currency}`,
    category: reference.category,
    label: CATEGORY_LABEL[reference.category] ?? reference.category,
    place: region === 'BR' ? 'Brasil' : 'Paraguai',
    country: region,
    state: rows[0]?.state ?? '',
    currency: rows[rows.length - 1].currency,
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
  /** Faixa (mín–máx) do período em BRL — banda/labels do gráfico. */
  minBrl: number;
  maxBrl: number;
  /** Faixa (mín–máx) na moeda da série (exibida quando a série não é BRL). */
  minLocal: number;
  maxLocal: number;
  /** Média do período anterior de mesmo tamanho (null quando não há base). */
  previousAverageBrl: number | null;
  /** Média do período anterior na moeda local (BRL quando a série é BRL). */
  previousAverageLocal: number | null;
  /** Variação da média vs. período anterior (%). */
  deltaVsPreviousPercent: number | null;
}

/** Recorta o período e calcula média + variação. Menos de 2 meses = `null`. */
export function summarizeSeries(series: PriceSeries, period: PricePeriod): PriceSummary | null {
  const months = monthsFor(period);
  const points = series.points.slice(-months);
  if (points.length < 2) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const deltaPercent =
    first.avg_price_brl > 0
      ? ((last.avg_price_brl - first.avg_price_brl) / first.avg_price_brl) * 100
      : 0;

  // Período anterior de mesmo tamanho, quando o histórico tem base para isso.
  const previousPoints = series.points.slice(
    Math.max(0, series.points.length - months * 2),
    series.points.length - months,
  );
  const previousAverageBrl = previousPoints.length ? weightedAverage(previousPoints, 'avg_price_brl') : null;
  const averageBrl = weightedAverage(points, 'avg_price_brl');
  const deltaVsPreviousPercent =
    previousAverageBrl && previousAverageBrl > 0
      ? ((averageBrl - previousAverageBrl) / previousAverageBrl) * 100
      : null;

  // Moeda local só considera pontos da moeda dominante (evita BRL+USD misturados).
  const localPoints = points.filter((point) => point.currency === last.currency);
  const localBasis = localPoints.length ? localPoints : points;
  const previousLocalPoints = previousPoints.filter((point) => point.currency === last.currency);
  const previousLocalBasis = previousLocalPoints.length ? previousLocalPoints : previousPoints;
  const previousAverageLocal = previousLocalBasis.length
    ? weightedAverage(previousLocalBasis, 'avg_price_local')
    : null;

  return {
    points,
    averageBrl,
    averageLocal: weightedAverage(localBasis, 'avg_price_local'),
    currency: last.currency,
    deltaPercent,
    months: points.length,
    sample: points.reduce((total, point) => total + point.sample_size, 0),
    firstMonth: first.month,
    lastMonth: last.month,
    minBrl: Math.min(...points.map((point) => point.avg_price_brl)),
    maxBrl: Math.max(...points.map((point) => point.avg_price_brl)),
    minLocal: Math.min(...localBasis.map((point) => point.avg_price_local)),
    maxLocal: Math.max(...localBasis.map((point) => point.avg_price_local)),
    previousAverageBrl,
    previousAverageLocal,
    deltaVsPreviousPercent,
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

