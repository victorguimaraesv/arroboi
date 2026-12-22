import type { Lot } from '../types';

export type FeedBlock =
  | { kind: 'lot'; lot: Lot; lotIndex: number }
  | { kind: 'announce' }
  | { kind: 'price' }
  | { kind: 'genetic' }
  | { kind: 'posts' }
  | { kind: 'news' };

/**
 * Ordem do feed "Início": os lotes mandam.
 *
 * lote, lote → CTA de anunciar → lote, lote → cotações → lote → genética →
 * lote → notícias → lote → comunicados → restante dos lotes.
 *
 * Os comunicados entram no meio do fluxo (depois de ~7 lotes), nunca no topo e
 * nunca no lugar dos lotes. Com feed curto, os blocos extras são anexados ao
 * fim para não desaparecerem.
 */
export function buildFeedBlocks(
  feed: Lot[],
  { genetic, posts = false }: { genetic: boolean; posts?: boolean },
): FeedBlock[] {
  const items: FeedBlock[] = [];
  feed.forEach((lot, lotIndex) => {
    items.push({ kind: 'lot', lot, lotIndex });
    if (lotIndex === 1) items.push({ kind: 'announce' });
    if (lotIndex === 3) items.push({ kind: 'price' });
    if (lotIndex === 4 && genetic) items.push({ kind: 'genetic' });
    if (lotIndex === 5) items.push({ kind: 'news' });
    if (lotIndex === 6 && posts) items.push({ kind: 'posts' });
  });

  const present = new Set(items.map((item) => item.kind));
  if (!present.has('announce')) items.push({ kind: 'announce' });
  if (!present.has('price')) items.push({ kind: 'price' });
  if (!present.has('genetic') && genetic) items.push({ kind: 'genetic' });
  if (!present.has('news')) items.push({ kind: 'news' });
  if (!present.has('posts') && posts) items.push({ kind: 'posts' });

  return items;
}
