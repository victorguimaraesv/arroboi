import type { RawLot } from '../../types';
import { readSeedJson } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

interface PortalPecuariaResponse {
  data: {
    id: number | string;
    titulo: string;
    detalhe?: string;
    raca?: string;
    categoria?: string;
    quantidade?: number;
    peso_medio_kg?: number;
    idade_meses?: number;
    preco?: number;
    moeda?: string;
    municipio?: string;
    uf?: string;
    fazenda?: string;
    anunciante_tipo?: string;
    publicado_em?: string;
    fotos?: string[];
  }[];
}

/** Portal de classificados com API interna JSON (não documentada publicamente). */
export const portalPecuaria: Connector = {
  name: 'portal-pecuaria-br',
  countryCode: 'BR',
  kind: 'json',
  sourceUrl: 'https://portal-pecuaria.example.com.br/api/v1/animais?pais=BR',
  seedFile: 'br/portal-pecuaria.json',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    const payload = ctx.offline
      ? await readSeedJson<PortalPecuariaResponse>(this.seedFile)
      : await ctx.http.getJson<PortalPecuariaResponse>(this.sourceUrl, {
          headers: { 'X-Requested-With': 'ArroboiIngest' },
        });

    return (payload.data ?? []).map<RawLot>((item) => ({
      externalId: String(item.id),
      title: item.titulo,
      description: item.detalhe,
      breed: item.raca,
      category: item.categoria,
      quantity: item.quantidade,
      weightKg: item.peso_medio_kg,
      ageMonths: item.idade_meses,
      price: item.preco,
      currency: item.moeda ?? 'BRL',
      priceUnit: 'cabeca',
      city: item.municipio,
      state: item.uf,
      country: 'BR',
      farmName: item.fazenda,
      sourceType: item.anunciante_tipo === 'leiloeira' ? 'leilao' : 'venda_direta',
      auctionHouse: item.anunciante_tipo === 'leiloeira' ? item.fazenda : undefined,
      auctionStatus: 'live',
      mediaUrls: item.fotos,
      rawDate: item.publicado_em,
      rawUrl: `https://portal-pecuaria.example.com.br/anuncio/${item.id}`,
    }));
  },
};
