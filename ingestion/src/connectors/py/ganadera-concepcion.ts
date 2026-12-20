import type { RawLot } from '../../types';
import { readSeedJson } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

interface GanaderaItem {
  id: string;
  titulo: string;
  descripcion?: string;
  raza?: string;
  categoria?: string;
  cantidad?: number;
  peso_kg?: number;
  edad_meses?: number;
  precio_usd?: number;
  ciudad?: string;
  departamento?: string;
  estancia?: string;
  estado?: string;
  fotos?: string[];
  publicado?: string;
}

/** Ganadera do Paraguai com API JSON interna (preços em USD). */
export const ganaderaConcepcion: Connector = {
  name: 'ganadera-concepcion-py',
  countryCode: 'PY',
  kind: 'json',
  sourceUrl: 'https://ganadera-concepcion.example.com.py/api/lotes',
  seedFile: 'py/ganadera-concepcion.json',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    const payload = ctx.offline
      ? await readSeedJson<{ items: GanaderaItem[] }>(this.seedFile)
      : await ctx.http.getJson<{ items: GanaderaItem[] }>(this.sourceUrl);

    return (payload.items ?? []).map<RawLot>((item) => ({
      externalId: item.id,
      title: item.titulo,
      description: item.descripcion,
      breed: item.raza,
      category: item.categoria,
      quantity: item.cantidad,
      weightKg: item.peso_kg,
      ageMonths: item.edad_meses,
      price: item.precio_usd,
      currency: 'USD',
      priceUnit: 'cabeca',
      city: item.ciudad,
      state: item.departamento,
      country: 'PY',
      farmName: item.estancia,
      sourceType: 'venda_direta',
      auctionStatus: item.estado,
      mediaUrls: item.fotos,
      rawDate: item.publicado,
      rawUrl: `https://ganadera-concepcion.example.com.py/lote/${item.id}`,
    }));
  },
};
