import { load } from 'cheerio';
import type { RawLot } from '../../types';
import { readSeed } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

/** Leiloeira de MS com paginação de 2 páginas e HTML estático. */
export const leiloeiraValeParana: Connector = {
  name: 'leiloeira-vale-parana-br',
  countryCode: 'BR',
  kind: 'html',
  sourceUrl: 'https://vale-parana.example.com.br/leiloes',
  seedFile: 'br/leiloeira-vale-parana.html',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    if (ctx.offline) {
      const html = await readSeed(this.seedFile);
      return parseValeParana(html);
    }
    const lots: RawLot[] = [];
    for (const page of [1, 2]) {
      const html = await ctx.http.getText(`${this.sourceUrl}?pagina=${page}`);
      lots.push(...parseValeParana(html));
      ctx.log.info(`página ${page}: ${lots.length} lotes acumulados`);
    }
    return lots;
  },
};

export function parseValeParana(html: string): RawLot[] {
  const $ = load(html);
  const lots: RawLot[] = [];

  $('div.auction-item').each((_index, element) => {
    const item = $(element);
    const title = item.find('h3.auction-title').text().trim();
    if (!title) return;

    const lotHref = item.find('a.auction-link').attr('href') ?? '';
    lots.push({
      externalId: item.attr('data-id') ?? lotHref.split('/').pop(),
      title,
      description: item.find('p.auction-description').text().trim(),
      breed: item.find('span.auction-breed').text().trim() || undefined,
      category: item.find('span.auction-category').text().trim() || undefined,
      quantity: item.find('span.auction-heads').text().trim() || undefined,
      weightArrobas: item.find('span.auction-weight').text().trim() || undefined,
      ageLabel: item.find('span.auction-age').text().trim() || undefined,
      price: item.find('strong.auction-price').text().trim() || undefined,
      currency: 'BRL',
      priceUnit: item.find('span.auction-unit').text().trim() || 'cabeca',
      city: item.find('span.auction-city').text().trim() || undefined,
      state: item.find('span.auction-state').text().trim() || undefined,
      country: 'BR',
      farmName: item.find('span.auction-farm').text().trim() || undefined,
      auctionHouse: 'Leiloeira Vale do Paraná',
      lotNumber: item.find('span.auction-lot').text().replace('#', '').trim() || undefined,
      auctionStatus: item.find('span.auction-status').text().trim() || undefined,
      sourceType: 'leilao',
      rawUrl: lotHref || undefined,
    });
  });

  return lots;
}
