/**
 * Mídia de fallback determinística — ESPELHA `src/lib/media.ts` do app.
 *
 * Mesmas listas, mesma faixa de quantidade e mesmo hash FNV-1a, para que a
 * capa escolhida na ingestão seja a mesma que o cliente escolheria. Assim:
 *  - o mesmo lote reingerido mantém a foto (hash de source_id + id/url/título);
 *  - lotes vizinhos de mesma faixa/categoria tendem a fotos diferentes;
 *  - nenhuma imagem é baixada/gerada: só se aponta para o acervo local
 *    licenciado (`public/media/*.webp`) — offline-safe e sem CSP nova.
 */

export const FALLBACK_PHOTO = '/media/fallback-gado.webp';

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

const FEMALE_CATEGORIES = new Set(['matriz', 'novilha', 'vaca_invernada', 'leite']);

export type SizeBand = 'unico' | 'pequeno' | 'medio' | 'grande' | 'lote_grande';

/** Mesma regra do app (`lotSizeBand`). */
export function sizeBand(quantity: number | null | undefined): SizeBand {
  const heads = Number(quantity ?? 0);
  if (!Number.isFinite(heads) || heads <= 1) return 'unico';
  if (heads <= 30) return 'pequeno';
  if (heads <= 120) return 'medio';
  if (heads <= 300) return 'grande';
  return 'lote_grande';
}

/** Mesmo repertório do app (`bandPoolFor`): faixa × categoria. */
export function bandPool(category: string, quantity: number | null | undefined): string[] {
  if (category === 'semen') return TOUROS;
  switch (sizeBand(quantity)) {
    case 'unico':
      return FEMALE_CATEGORIES.has(category) ? MATRIZES : TOUROS;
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

/** FNV-1a de 32 bits — idêntico ao `hash()` de `src/lib/media.ts`. */
export function fnv1a(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

/**
 * Escolha determinística do fallback: mesma chave ⇒ mesma foto. A chave usa o
 * `source_id` + identidade estável do anúncio (id externo > URL > título), de
 * modo que reingestões não trocam a capa e títulos iguais não colidem entre si.
 */
export function fallbackMediaFor(input: {
  sourceId: string;
  externalId?: string;
  rawUrl?: string;
  title: string;
  category: string;
  quantity?: number | null;
  breed?: string;
}): string {
  const identity = input.externalId?.trim() || input.rawUrl?.trim() || input.title.trim();
  const key = `${input.sourceId}:${identity}|${sizeBand(input.quantity ?? null)}|${input.category}|${
    input.breed ?? ''
  }`;
  const pool = bandPool(input.category, input.quantity ?? null);
  if (!pool.length) return FALLBACK_PHOTO;
  return pool[fnv1a(key) % pool.length] ?? FALLBACK_PHOTO;
}
