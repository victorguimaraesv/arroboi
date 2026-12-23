import type { CountryCode, CurrencyCode, NormalizedLot } from '../types';

/**
 * Agregação mensal de `price_history` a partir dos lotes reais.
 *
 * O banco tem `unique (country_code, state, category, month)`, então a série é
 * idempotente: rodar de novo no mesmo mês atualiza a linha em vez de duplicar.
 * Só entram lotes ativos, com preço > 0 e que não sejam "a combinar".
 */
export interface PricePointInput {
  country_code: CountryCode;
  state: string;
  category: string;
  month: string;
  price: number;
  price_brl: number;
  currency: CurrencyCode;
}

export interface PriceHistoryRow {
  id: string;
  country_code: CountryCode;
  state: string;
  category: string;
  month: string;
  avg_price_brl: number;
  avg_price_local: number;
  currency: CurrencyCode;
  sample_size: number;
}

/**
 * Unidade de preço esperada por categoria — espelha `priceUnitOf` em
 * `src/lib/prices.ts`. Serve para não misturar R$/@ (boi gordo) com R$/cab. na
 * mesma linha de `price_history` (a tabela não tem coluna de unidade).
 */
export function expectedPriceUnit(category: string): 'arroba' | 'cabeca' | 'dose' {
  if (category === 'boi_gordo') return 'arroba';
  if (category === 'semen') return 'dose';
  return 'cabeca';
}

/**
 * Normaliza a praça antes do upsert: UF brasileira em maiúsculas (MS, GO) e
 * departamento paraguaio em Title Case (Amambay, Concepción). Sem isso a mesma
 * praça vira duas séries ("Amambay" x "AMAMBAY").
 */
export function canonicalState(country: CountryCode, state: string): string {
  const clean = (state ?? '').trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  if (country === 'BR') return clean.toUpperCase().slice(0, 2);
  return clean
    .toLowerCase()
    .split(' ')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}

const slug = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

/** `2026-12-23T10:00:00Z` → `2026-12` (mês UTC do anúncio). */
export function monthOf(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

type LotLike = Pick<
  NormalizedLot,
  | 'country_code'
  | 'state'
  | 'category'
  | 'price'
  | 'price_brl_est'
  | 'currency'
  | 'created_at'
  | 'is_active'
> & { price_on_request?: boolean; price_unit?: string };

/**
 * Converte lotes em pontos brutos (um por lote elegível).
 * Lotes cuja unidade não é a esperada para a categoria (ex.: boi gordo vendido
 * por cabeça dentro da série R$/@) ficam de fora: série de gráfico não pode
 * misturar unidades.
 */
export function pricePointsFromLots(lots: LotLike[]): PricePointInput[] {
  const points: PricePointInput[] = [];
  for (const lot of lots) {
    if (lot.is_active === false || lot.price_on_request) continue;
    if (!Number.isFinite(lot.price) || lot.price <= 0) continue;
    if (!Number.isFinite(lot.price_brl_est) || lot.price_brl_est <= 0) continue;
    if (lot.price_unit && lot.price_unit !== expectedPriceUnit(lot.category)) continue;
    const state = canonicalState(lot.country_code, lot.state);
    if (!state) continue;
    const month = monthOf(lot.created_at);
    if (!month) continue;
    points.push({
      country_code: lot.country_code,
      state,
      category: lot.category,
      month,
      price: lot.price,
      price_brl: lot.price_brl_est,
      currency: lot.currency,
    });
  }
  return points;
}

/** Média ponderada simples por (país, estado, categoria, mês). */
export function buildPriceHistoryRows(points: PricePointInput[]): PriceHistoryRow[] {
  const groups = new Map<string, PricePointInput[]>();
  for (const point of points) {
    const key = `${point.country_code}|${point.state}|${point.category}|${point.month}`;
    groups.set(key, [...(groups.get(key) ?? []), point]);
  }
  return [...groups.values()]
    .map((rows) => {
      const first = rows[0];
      const size = rows.length;
      const avgBrl = rows.reduce((sum, row) => sum + row.price_brl, 0) / size;
      // Moeda predominante do bucket (empate fica com a do primeiro lote).
      const counts = new Map<CurrencyCode, number>();
      for (const row of rows) counts.set(row.currency, (counts.get(row.currency) ?? 0) + 1);
      const currency = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? first.currency;
      // `avg_price_local` só considera linhas da moeda predominante: média de
      // BRL com USD no mesmo campo não significa nada. `avg_price_brl` segue
      // usando todos os lotes (já convertidos para BRL).
      const localRows = rows.filter((row) => row.currency === currency);
      const avgLocal = localRows.reduce((sum, row) => sum + row.price, 0) / localRows.length;
      return {
        id: `ph_${first.country_code}_${slug(first.state)}_${first.category}_${first.month}`,
        country_code: first.country_code,
        state: first.state,
        category: first.category,
        month: first.month,
        avg_price_brl: Math.round(avgBrl * 100) / 100,
        avg_price_local: Math.round(avgLocal * 100) / 100,
        currency,
        sample_size: size,
      };
    })
    .sort((a, b) =>
      `${a.country_code}${a.state}${a.category}${a.month}`.localeCompare(
        `${b.country_code}${b.state}${b.category}${b.month}`,
      ),
    );
}
