import type { Lot, LotCategory, NewsItem, NewsTheme } from '../types';

/**
 * Distribuição das fotos locais já licenciadas no projeto
 * (`public/media/*.webp` — Pexels + Wikimedia, ver `public/media/credits.html`).
 *
 * Nada aqui baixa ou gera imagem: o papel do módulo é **diversificar** o acervo
 * existente, porque o mesmo arquivo aparecia como capa de 3–4 lotes no feed.
 */

const FALLBACK_PHOTO = '/media/fallback-gado.webp';

const BEZERROS = [
  '/media/nelore-bezerros-01.webp',
  '/media/nelore-bezerros-02.webp',
  '/media/bezerros-01.webp',
  '/media/bezerros-02.webp',
  '/media/bezerros-angus-01.webp',
];

const MATRIZES = [
  '/media/nelore-matriz-01.webp',
  '/media/nelore-matriz-02.webp',
  '/media/nelore-vacas-01.webp',
  '/media/nelore-vacas-02.webp',
  '/media/nelore-vacas-03.webp',
  '/media/vacas-brahman-01.webp',
];

const TOUROS = [
  '/media/nelore-touro-01.webp',
  '/media/nelore-touro-02.webp',
  '/media/touros-brahman-01.webp',
  '/media/touros-brahman-02.webp',
  '/media/touro-cruzamento-01.webp',
];

const GADO = [
  '/media/nelore-lote-01.webp',
  '/media/novilhas-angus-01.webp',
  '/media/novilhas-angus-02.webp',
  '/media/vacas-cruzadas-01.webp',
];

const PASTO = ['/media/nelore-pasto-01.webp', '/media/nelore-pasto-02.webp', '/media/pasto-01.webp'];

const CONFINAMENTO = [
  '/media/confinamento-01.webp',
  '/media/confinamento-02.webp',
  '/media/confinamento-03.webp',
];

/** Acervo inteiro: última reserva quando a lista da categoria já foi usada. */
const ALL_PHOTOS = Array.from(
  new Set([...BEZERROS, ...MATRIZES, ...TOUROS, ...GADO, ...PASTO, ...CONFINAMENTO]),
);

/** Pool por categoria de lote — a primeira foto do anúncio continua tendo prioridade. */
const LOT_POOL: Record<LotCategory, string[]> = {
  bezerro: BEZERROS,
  desmama: BEZERROS,
  pequeno_lote: BEZERROS,
  boi_gordo: [...GADO, ...MATRIZES],
  novilho: [...GADO, ...MATRIZES],
  novilha: [...MATRIZES, ...GADO],
  vaca_invernada: [...MATRIZES, ...PASTO],
  confinamento: [...CONFINAMENTO, ...GADO],
  leite: [...MATRIZES, ...PASTO],
  touro_po: [...TOUROS, ...GADO],
  touro: [...TOUROS, ...GADO],
  matriz: [...MATRIZES, ...GADO],
  semen: TOUROS,
};

/** Pool por tema de notícia (mesmo acervo licenciado, outro recorte). */
const NEWS_POOL: Record<NewsTheme, string[]> = {
  mercado: [...GADO, ...MATRIZES],
  genetica: TOUROS,
  sanidade: [...PASTO, ...BEZERROS],
  leiloes: [...GADO, ...TOUROS],
  pracas: PASTO,
  clima: PASTO,
  leite: [...MATRIZES, ...PASTO],
  tecnologia: [...CONFINAMENTO, ...GADO],
};

/** FNV-1a: hash estável por id, para a mesma capa não mudar a cada render. */
function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function rotated(candidates: string[], seed: number): string[] {
  if (candidates.length === 0) return [];
  const start = seed % candidates.length;
  return [...candidates.slice(start), ...candidates.slice(0, start)];
}

/**
 * Escolhe uma capa por item evitando repetição dentro da mesma lista.
 * Ordem: mídia do item → pool da categoria → acervo completo → repete o
 * candidato preferido (nunca quebra, nunca fica sem foto).
 */
function pickDiverse<T>(
  items: T[],
  candidatesOf: (item: T) => string[],
  idOf: (item: T) => string,
  extraPool: string[] = [],
) {
  const used = new Set<string>();
  const picks: Record<string, string> = {};
  for (const item of items) {
    const candidates = rotated(
      Array.from(new Set(candidatesOf(item))).filter(Boolean),
      hash(idOf(item)),
    );
    const pick =
      candidates.find((photo) => !used.has(photo)) ??
      extraPool.find((photo) => !used.has(photo)) ??
      candidates[0] ??
      extraPool[0] ??
      FALLBACK_PHOTO;
    used.add(pick);
    picks[idOf(item)] = pick;
  }
  return picks;
}

/** Candidatos de foto de um lote: mídia do anúncio + pool da categoria. */
export function lotPhotoCandidates(lot: Lot): string[] {
  return [...(lot.media_urls ?? []), ...(LOT_POOL[lot.category] ?? GADO)];
}

/** Mapa `lotId -> capa` sem repetir foto entre os cards visíveis do feed. */
export function diverseLotCovers(lots: Lot[]): Record<string, string> {
  return pickDiverse(
    lots,
    (lot) => lotPhotoCandidates(lot),
    (lot) => lot.id,
    ALL_PHOTOS,
  );
}

/** Mapa `newsId -> foto` sem repetir foto entre os cards de notícia. */
export function diverseNewsPhotos(items: NewsItem[]): Record<string, string> {
  return pickDiverse(
    items,
    (item) => [...(NEWS_POOL[item.theme] ?? GADO), ...GADO],
    (item) => item.id,
    ALL_PHOTOS,
  );
}

export { FALLBACK_PHOTO };
