import type { Lot } from '../types';

export type FeedBlock =
  | { kind: 'lot'; lot: Lot; lotIndex: number }
  | { kind: 'announce' }
  | { kind: 'price' }
  | { kind: 'genetic' }
  | { kind: 'news' };

/**
 * Ordem do feed "Início": os lotes mandam.
 *
 * lote, lote → CTA de anunciar → lote, lote → cotações → lote → genética →
 * lote → notícias → restante dos lotes.
 *
 * Comunicados não entram aqui: eles ficam numa faixa secundária depois dos
 * lotes (nunca cobrindo o feed). Se o feed for curto, os blocos extras são
 * anexados ao fim para não desaparecerem.
 */
export function buildFeedBlocks(feed: Lot[], { genetic }: { genetic: boolean }): FeedBlock[] {
  const items: FeedBlock[] = [];
  feed.forEach((lot, lotIndex) => {
    items.push({ kind: 'lot', lot, lotIndex });
    if (lotIndex === 1) items.push({ kind: 'announce' });
    if (lotIndex === 3) items.push({ kind: 'price' });
    if (lotIndex === 4 && genetic) items.push({ kind: 'genetic' });
    if (lotIndex === 5) items.push({ kind: 'news' });
  });

  const present = new Set(items.map((item) => item.kind));
  if (!present.has('announce')) items.push({ kind: 'announce' });
  if (!present.has('price')) items.push({ kind: 'price' });
  if (!present.has('genetic') && genetic) items.push({ kind: 'genetic' });
  if (!present.has('news')) items.push({ kind: 'news' });

  return items;
}
