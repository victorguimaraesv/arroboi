import { load } from 'cheerio';
import type { RawLot } from '../../types';
import { readSeed } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

/** Consignatária paraguaia com HTML estático em espanhol. */
export const consignatariaDelEste: Connector = {
  name: 'consignataria-del-este-py',
  countryCode: 'PY',
  kind: 'html',
  sourceUrl: 'https://consignataria-deleste.example.com.py/remates',
  seedFile: 'py/consignataria-del-este.html',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    const html = ctx.offline
      ? await readSeed(this.seedFile)
      : await ctx.http.getText(this.sourceUrl);
    return parseConsignatariaDelEste(html);
  },
};

export function parseConsignatariaDelEste(html: string): RawLot[] {
  const $ = load(html);
  const lots: RawLot[] = [];

  $('.remate-lote').each((_index, element) => {
    const node = $(element);
    const title = node.find('.lote-titulo').text().trim();
    if (!title) return;

    lots.push({
      externalId: node.attr('data-lote') ?? undefined,
      title,
      description: node.find('.lote-detalle').text().trim(),
      breed: node.find('.lote-raza').text().trim() || undefined,
      category: node.find('.lote-categoria').text().trim() || undefined,
      sex: node.find('.lote-sexo').text().trim() || undefined,
      quantity: node.find('.lote-cantidad').text().trim() || undefined,
      weightKg: node.find('.lote-peso').text().trim() || undefined,
      ageLabel: node.find('.lote-edad').text().trim() || undefined,
      price: node.find('.lote-precio').text().trim() || undefined,
      currency: node.find('.lote-moneda').text().trim() || 'USD',
      priceUnit: node.find('.lote-unidad').text().trim() || 'cabeca',
      city: node.find('.lote-ciudad').text().trim() || undefined,
      state: node.find('.lote-departamento').text().trim() || undefined,
      country: 'PY',
      farmName: node.find('.lote-estancia').text().trim() || undefined,
      auctionHouse: 'Consignataria del Este',
      lotNumber: node.find('.lote-numero').text().replace('#', '').trim() || undefined,
      auctionStatus: node.find('.lote-estado').text().trim() || undefined,
      sourceType: 'leilao',
      healthNotes: node.find('.lote-sanidad').text().trim() || undefined,
      mediaUrls: node
        .find('img.lote-foto')
        .map((_i, img) => $(img).attr('src') ?? '')
        .get()
        .filter(Boolean),
      rawUrl: node.find('a.lote-link').attr('href') ?? undefined,
    });
  });

  return lots;
}
