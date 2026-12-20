import { load } from 'cheerio';
import type { RawLot } from '../../types';
import { fetchRenderedHtml } from '../../core/browser';
import { readSeed } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

/**
 * Feira paraguaia cujo site é uma SPA (React). O HTML inicial vem vazio:
 * por isso usamos Playwright quando online e um snapshot já renderizado offline.
 */
export const feriaConcepcion: Connector = {
  name: 'feria-concepcion-py',
  countryCode: 'PY',
  kind: 'spa',
  sourceUrl: 'https://feria-concepcion.example.com.py/ganado',
  seedFile: 'py/feria-concepcion.html',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    let html: string;
    if (ctx.offline) {
      html = await readSeed(this.seedFile);
    } else {
      try {
        html = await ctx.http.getText(this.sourceUrl, { respectRobots: true });
        if (html.length < 2000) throw new Error('HTML inicial sem conteúdo (SPA)');
      } catch (error) {
        ctx.log.warn(
          `SPA detectada em ${this.sourceUrl}; acionando fallback Playwright (${
            error instanceof Error ? error.message : 'erro'
          })`,
        );
        html = await fetchRenderedHtml(this.sourceUrl, ctx.log);
      }
    }
    return parseFeriaConcepcion(html);
  },
};

export function parseFeriaConcepcion(html: string): RawLot[] {
  const $ = load(html);
  const lots: RawLot[] = [];

  $('[data-testid="animal-card"]').each((_index, element) => {
    const node = $(element);
    const title = node.find('[data-testid="animal-title"]').text().trim();
    if (!title) return;

    lots.push({
      externalId: node.attr('data-animal-id') ?? undefined,
      title,
      description: node.find('[data-testid="animal-description"]').text().trim(),
      breed: node.find('[data-testid="animal-breed"]').text().trim() || undefined,
      category: node.find('[data-testid="animal-category"]').text().trim() || undefined,
      sex: node.find('[data-testid="animal-sex"]').text().trim() || undefined,
      quantity: node.find('[data-testid="animal-quantity"]').text().trim() || undefined,
      weightKg: node.find('[data-testid="animal-weight"]').text().trim() || undefined,
      ageLabel: node.find('[data-testid="animal-age"]').text().trim() || undefined,
      price: node.find('[data-testid="animal-price"]').text().trim() || undefined,
      currency: node.find('[data-testid="animal-currency"]').text().trim() || 'PYG',
      city: node.find('[data-testid="animal-city"]').text().trim() || undefined,
      state: node.find('[data-testid="animal-department"]').text().trim() || undefined,
      country: 'PY',
      farmName: node.find('[data-testid="animal-farm"]').text().trim() || undefined,
      sourceType: 'venda_direta',
      mediaUrls: node
        .find('img')
        .map((_i, img) => $(img).attr('src') ?? '')
        .get()
        .filter(Boolean),
      rawUrl: node.find('a').attr('href') ?? undefined,
    });
  });

  return lots;
}
