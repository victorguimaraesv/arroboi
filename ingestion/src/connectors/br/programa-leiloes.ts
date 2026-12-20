import { load } from 'cheerio';
import type { RawLot } from '../../types';
import { readSeed } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

/**
 * Leiloeira brasileira com HTML estático.
 * Selectors documentados a partir do layout público; troque `sourceUrl`
 * pelo endpoint autorizado do parceiro.
 */
export const programaLeiloes: Connector = {
  name: 'programa-leiloes-br',
  countryCode: 'BR',
  kind: 'html',
  sourceUrl: 'https://programa-leiloes.example.com.br/lotes',
  seedFile: 'br/programa-leiloes.html',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    const html = ctx.offline
      ? await readSeed(this.seedFile)
      : await ctx.http.getText(this.sourceUrl);
    return parseProgramaLeiloes(html);
  },
};

export function parseProgramaLeiloes(html: string): RawLot[] {
  const $ = load(html);
  const lots: RawLot[] = [];

  $('article.lot-card').each((_index, element) => {
    const card = $(element);
    const title = card.find('.lot-title').text().trim();
    if (!title) return;

    lots.push({
      externalId: card.attr('data-lot-id') ?? undefined,
      title,
      description: card.find('.lot-description').text().trim(),
      breed: card.find('.lot-breed').text().trim() || undefined,
      category: card.find('.lot-category').text().trim() || undefined,
      sex: card.find('.lot-sex').text().trim() || undefined,
      quantity: card.find('.lot-quantity').text().trim() || undefined,
      weightKg: card.find('.lot-weight').text().trim() || undefined,
      ageLabel: card.find('.lot-age').text().trim() || undefined,
      price: card.find('.lot-price').text().trim() || undefined,
      priceUnit: card.find('.lot-price-unit').text().trim() || undefined,
      currency: card.find('.lot-currency').text().trim() || 'BRL',
      city: card.find('.lot-city').text().trim() || undefined,
      state: card.find('.lot-state').text().trim() || undefined,
      country: 'BR',
      farmName: card.find('.lot-farm').text().trim() || undefined,
      auctionHouse: card.find('.lot-auctioneer').text().trim() || 'Programa Leilões',
      lotNumber: card.find('.lot-number').text().replace('#', '').trim() || undefined,
      auctionStatus: card.find('.lot-status').text().trim() || undefined,
      sourceType: 'leilao',
      mediaUrls: card
        .find('img.lot-photo')
        .map((_i, img) => $(img).attr('src') ?? '')
        .get()
        .filter(Boolean),
      healthNotes: card.find('.lot-health').text().trim() || undefined,
      rawUrl: card.find('a.lot-link').attr('href') ?? undefined,
      rawDate: card.attr('data-published-at') ?? undefined,
    });
  });

  return lots;
}
