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
  manejo: [...CONFINAMENTO, ...PASTO],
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
  return [...realPhotos(lot), ...bandPoolFor(lot), ...(LOT_POOL[lot.category] ?? GADO)];
}

/**
 * Faixa de quantidade do lote — define o repertório de fallback (um touro
 * sozinho não pode ser ilustrado com um curral cheio, e um lote de 400
 * cabeças não pode aparecer como um único animal).
 */
export type LotSizeBand = 'unico' | 'pequeno' | 'medio' | 'grande' | 'lote_grande';

export function lotSizeBand(quantity: number | null | undefined): LotSizeBand {
  const heads = Number(quantity ?? 0);
  if (!Number.isFinite(heads) || heads <= 1) return 'unico';
  if (heads <= 30) return 'pequeno';
  if (heads <= 120) return 'medio';
  if (heads <= 300) return 'grande';
  return 'lote_grande';
}

/** Categorias cujo animal é fêmea (matriz/vaca/novilha/leite). */
const FEMALE_CATEGORIES = new Set<LotCategory>(['matriz', 'novilha', 'vaca_invernada', 'leite']);

/** Repertório P&B de fallback por faixa × categoria (acervo local licenciado). */
function bandPoolFor(lot: Pick<Lot, 'quantity' | 'category'>): string[] {
  const band = lotSizeBand(lot.quantity);
  if (lot.category === 'semen') return TOUROS;
  switch (band) {
    case 'unico':
      return FEMALE_CATEGORIES.has(lot.category) ? MATRIZES : TOUROS;
    case 'pequeno':
      return [...BEZERROS, ...MATRIZES];
    case 'medio':
      return [...GADO, ...BEZERROS];
    case 'grande':
      return [...PASTO, ...GADO];
    default:
      return [...CONFINAMENTO, ...PASTO];
  }
}

/** Mídia real do lote (fonte/usuário) — o fallback local não conta como foto real. */
export function realPhotos(lot: Pick<Lot, 'media_urls'>): string[] {
  return (lot.media_urls ?? [])
    .map((url) => (url ?? '').trim())
    .filter((url) => Boolean(url) && url !== FALLBACK_PHOTO);
}

/**
 * Fallback determinístico (P&B, acervo local licenciado): mesma faixa de
 * quantidade + mesma categoria + mesmo id ⇒ sempre a mesma foto. Sem internet,
 * sem imagem gerada, sem repetir o mesmo arquivo entre lotes vizinhos quando
 * `diverseLotCovers` está em uso.
 */
export function lotFallbackPhoto(
  lot: Pick<Lot, 'id' | 'quantity' | 'category' | 'breed'>,
): string {
  // Chave determinística: id + faixa de quantidade + categoria + raça.
  const key = `${lot.id}|${lotSizeBand(lot.quantity)}|${lot.category}|${lot.breed ?? ''}`;
  const pool = rotated(bandPoolFor(lot), hash(key));
  return pool[0] ?? FALLBACK_PHOTO;
}

/**
 * Capa do lote para cards e listas:
 *   1. foto real (fonte ou usuário) — sempre tem prioridade;
 *   2. fallback por faixa de quantidade × categoria (determinístico);
 *   3. fallback neutro local (`fallback-gado.webp`).
 */
export function lotCover(
  lot: Pick<Lot, 'id' | 'quantity' | 'category' | 'media_urls' | 'breed'>,
): string {
  return realPhotos(lot)[0] ?? lotFallbackPhoto(lot);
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
