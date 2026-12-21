import type { RawLot } from '../../types';
import { readSeedJson } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

interface RegionalItem {
  id: string | number;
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
  pais?: 'BR' | 'PY';
  fazenda?: string;
  tipo?: 'leilao' | 'venda_direta';
  leiloeira?: string;
  lote?: string;
  publicado_em?: string;
  fotos?: string[];
}

/**
 * Fonte regional configurável. A URL fica em ingestion/sources.json e pode ser
 * sobrescrita por ARROBOI_REGIONAL_SOURCE_URL; offline lê o snapshot local.
 */
export const regionalBrasil: Connector = {
  name: 'regional-br-norte-mg-ne',
  countryCode: 'BR',
  kind: 'json',
  sourceUrl:
    process.env.ARROBOI_REGIONAL_SOURCE_URL ??
    'https://regional.example.com.br/api/v1/lotes?uf=MG,PA,BA,TO',
  seedFile: 'br/regional-portal.json',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    const payload = ctx.offline
      ? await readSeedJson<{ items: RegionalItem[] }>(this.seedFile)
      : await ctx.http.getJson<{ items: RegionalItem[] }>(this.sourceUrl);

    return (payload.items ?? []).map<RawLot>((item) => ({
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
      country: item.pais ?? 'BR',
      farmName: item.fazenda,
      sourceType: item.tipo ?? (item.leiloeira ? 'leilao' : 'venda_direta'),
      auctionHouse: item.leiloeira,
      lotNumber: item.lote,
      auctionStatus: item.leiloeira ? 'upcoming' : undefined,
      mediaUrls: item.fotos,
      rawDate: item.publicado_em,
      rawUrl: `https://regional.example.com.br/lote/${item.id}`,
    }));
  },
};
