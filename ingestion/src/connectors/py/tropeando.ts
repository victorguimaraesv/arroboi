import type { RawLot } from '../../types';
import { cleanText } from '../../normalizers/text';
import { readSeedJson } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

/**
 * Tropeando (PY) — subastas online de gado.
 *
 * O site `tropeando.com.py/subastas` é um SPA Angular; o HTML inicial não tem
 * os cards. Inspecionado com Playwright (`--browser`): o próprio SPA chama
 *  - `GET  /api/periodo-actual`    → período vigente (`{ id, descripcion, abierto }`);
 *  - `POST /api/subastas-filtrado` → lotes do período com `cantidad`, `peso`,
 *    `categoria`, `raza`, `precioBase`, `precioCompraDirecta`,
 *    `establecimiento.departamento` e `imagenes[]`.
 * Consumimos essa mesma API pública (JSON), mais estável que os seletores DOM.
 *
 * Preço: Tropeando publica em guaranis (PYG) por cabeça. Se `precioCompraDirecta`
 * e `precioBase` forem 0, o lote entra como `priceOnRequest` ("a combinar") —
 * nunca inventamos valor. Data/hora vem sem fuso; aplicamos UTC-3 do Paraguai.
 */
export const tropeando: Connector = {
  name: 'tropeando-py',
  label: 'Tropeando (Subastas PY)',
  countryCode: 'PY',
  kind: 'json',
  sourceKind: 'auction',
  sourceUrl: 'https://www.tropeando.com.py/api',
  seedFile: 'py/tropeando.json',
  timeoutMs: 90_000,

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    if (ctx.offline) {
      const payload = await readSeedJson<TropeandoLote[]>(this.seedFile);
      return (Array.isArray(payload) ? payload : []).map((item, index) => toRawLot(item, index));
    }

    // O registry/`.env` pode apontar para a raiz do site ou `/subastas`; a API
    // vive sempre em `<origin>/api`. Normalizamos para não bater no HTML do SPA.
    const base = apiBaseOf(this.sourceUrl);
    ctx.log.info(`Tropeando API base: ${base}`);
    const headers = apiHeaders();
    let lots: TropeandoLote[] = [];
    let periodError: string | null = null;

    // 1) Período vigente — mesmo caminho do SPA: periodo-actual → subastas-filtrado.
    try {
      const periods = await ctx.http.getJson<TropeandoPeriodo[]>(`${base}/periodo-actual`, {
        headers,
      });
      const current = periods?.find((period) => period.abierto) ?? periods?.[0];
      if (current?.id) {
        lots = await ctx.http.postJson<TropeandoLote[]>(
          `${base}/subastas-filtrado`,
          {
            _categorias: [],
            _marcas: [],
            _departamentos: [],
            _periodo: current.id,
          },
          { headers },
        );
        ctx.log.info(
          `período ${current.id} (${current.descripcion ?? 'sem descrição'}): ${lots.length} lote(s)`,
        );
      }
    } catch (error) {
      periodError = error instanceof Error ? error.message : String(error);
      ctx.log.warn(`período vigente falhou: ${periodError}`);
    }

    if (lots.length) return lots.map((item, index) => toRawLot(item, index));

    // 2) Fallback: listagem completa, só a janela recente (real; sem lotes antigos).
    const recentDays = Math.max(1, Number(process.env.ARROBOI_TROPEANDO_RECENT_DAYS ?? 45));
    let all: TropeandoLote[];
    try {
      all = await ctx.http.getJson<TropeandoLote[]>(`${base}/subastas`, { headers });
    } catch (error) {
      const fallbackError = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Tropeando ${base}: período vigente e fallback /subastas falharam. ` +
          `período: ${periodError ?? 'sem erro'} | /subastas: ${fallbackError}`,
      );
    }
    const cutoff = Date.now() - recentDays * 86_400_000;
    const recent = (Array.isArray(all) ? all : []).filter((item) => {
      const end = parsePyDate(item.fechaFinPuja)?.getTime() ?? 0;
      return end >= cutoff;
    });
    ctx.log.info(`fallback /subastas: ${recent.length} lote(s) nos últimos ${recentDays} dias`);
    return recent.map((item, index) => toRawLot(item, index));
  },
};

const SITE = 'https://www.tropeando.com.py';
const DEFAULT_API_BASE = `${SITE}/api`;

/**
 * Normaliza a URL configurada para a base da API (`<origin>/api`).
 * Aceita `https://www.tropeando.com.py/api`, `.../api/`, a raiz do site ou
 * `/subastas` — nunca inventa host: só recorta/aponta o caminho `/api`.
 */
export function apiBaseOf(sourceUrl: string): string {
  const trimmed = (sourceUrl ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_API_BASE;
  try {
    const parsed = new URL(trimmed);
    const path = parsed.pathname.replace(/\/+$/, '');
    const apiIndex = path.toLowerCase().indexOf('/api');
    if (apiIndex >= 0) {
      const after = path.slice(apiIndex + 4);
      const basePath = after === '' || after.startsWith('/') ? path.slice(0, apiIndex + 4) : '/api';
      return `${parsed.origin}${basePath}`;
    }
    return `${parsed.origin}/api`;
  } catch {
    return DEFAULT_API_BASE;
  }
}

/** Headers equivalentes aos do SPA (Accept/Origin/Referer) — sem cookies/sessão. */
function apiHeaders(): Record<string, string> {
  return {
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'es-PY,es;q=0.9',
    Origin: SITE,
    Referer: `${SITE}/subastas`,
  };
}

export interface TropeandoImagen {
  id?: number;
  url?: string;
}

export interface TropeandoEstablecimiento {
  nombre?: string;
  localidad?: string;
  departamento?: { id?: number; descripcion?: string };
  accesos?: string;
}

export interface TropeandoPeriodo {
  id?: number;
  descripcion?: string;
  abierto?: boolean;
  mes?: number;
  anho?: number;
}

export interface TropeandoLote {
  id: number;
  identificador?: number;
  numero?: string;
  categoria?: string;
  raza?: string;
  edad?: string;
  calidad?: string;
  estado?: string;
  estadoReproductivo?: string;
  nutricion?: string;
  sanitacion?: string;
  libercVacAftosa?: string;
  observaciones?: string;
  certificador?: string;
  cantidad?: number;
  peso?: string | number;
  pesoMaximo?: string;
  pesoMinimo?: string;
  latitud?: number;
  longitud?: number;
  activo?: boolean;
  vendido?: boolean;
  subasta?: boolean;
  compraDirecta?: boolean;
  enPeriodoPuja?: boolean;
  enPeriodoCompraDirecta?: boolean;
  fechaInicioPuja?: string;
  fechaFinPuja?: string;
  precioBase?: number;
  precioCompraDirecta?: number;
  ultimoMontoPujado?: number;
  precioVentaFinal?: number;
  imagenes?: TropeandoImagen[];
  establecimiento?: TropeandoEstablecimiento;
  periodo?: TropeandoPeriodo;
}

const PY_OFFSET = '-03:00';

/** `2026-12-15T19:00:00` (hora local PY) → Date com fuso UTC-3. */
export function parsePyDate(value: string | undefined): Date | null {
  const raw = (value ?? '').trim();
  if (!raw) return null;
  const iso = /(Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}${PY_OFFSET}`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Preço por cabeça em PYG: compra direta > base > último lance > venda final. */
export function pickPrice(item: TropeandoLote): number {
  for (const candidate of [
    item.precioCompraDirecta,
    item.precioBase,
    item.ultimoMontoPujado,
    item.precioVentaFinal,
  ]) {
    const value = Number(candidate);
    if (Number.isFinite(value) && value > 0) return value;
  }
  return 0;
}

/** Status derivado só das datas/flags reais da API — nunca chutado. */
export function statusOf(item: TropeandoLote, now = Date.now()): 'live' | 'upcoming' | 'closed' {
  if (item.vendido) return 'closed';
  const start = parsePyDate(item.fechaInicioPuja)?.getTime() ?? null;
  const end = parsePyDate(item.fechaFinPuja)?.getTime() ?? null;
  if (item.enPeriodoPuja || item.enPeriodoCompraDirecta) return 'live';
  if (start !== null && end !== null && now >= start && now <= end) return 'live';
  if (end !== null && end < now) return 'closed';
  if (start !== null && start > now) return 'upcoming';
  return item.activo ? 'upcoming' : 'closed';
}

function absoluteImageUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const base = url.includes('/imagenes/') ? '/' : url.startsWith('/') ? '' : '/imagenes/';
  return `${SITE}${base}${url.replace(/^\/+/, '')}`;
}

/** Converte um lote da API do Tropeando no RawLot do pipeline. */
export function toRawLot(item: TropeandoLote, index = 0): RawLot {
  const est = item.establecimiento ?? {};
  const localidad = cleanText(est.localidad ?? '');
  const [cityRaw, deptRaw] = localidad.split('/').map((part) => part.trim());
  const department =
    (est.departamento?.descripcion && cleanText(est.departamento.descripcion)) || deptRaw || '';
  const quantity = Number(item.cantidad);
  const weightKg =
    item.peso !== undefined && item.peso !== null && String(item.peso).trim() !== ''
      ? String(item.peso)
      : undefined;
  const price = pickPrice(item);
  const priceOnRequest = price <= 0;
  const start = parsePyDate(item.fechaInicioPuja);
  const end = parsePyDate(item.fechaFinPuja);
  const categoria = cleanText(item.categoria ?? '');
  const raza = cleanText(item.raza ?? '');
  const title = [quantity > 0 ? `${quantity} cab.` : '', categoria || 'Lote', raza && `• ${raza}`]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  const detailBits = [
    item.numero ? `Lote ${item.numero}` : '',
    item.periodo?.descripcion ? cleanText(item.periodo.descripcion) : '',
    item.pesoMinimo || item.pesoMaximo
      ? `Peso ${item.pesoMinimo ?? '?'}–${item.pesoMaximo ?? '?'} kg`
      : '',
    item.edad ? `Idade: ${cleanText(item.edad)}` : '',
    item.estadoReproductivo ? `Reprodução: ${cleanText(item.estadoReproductivo)}` : '',
    item.calidad ? `Qualidade: ${cleanText(item.calidad)}` : '',
    item.sanitacion ? `Sanidade: ${cleanText(item.sanitacion)}` : '',
    item.certificador ? `Certificador: ${cleanText(item.certificador)}` : '',
    item.observaciones ? cleanText(item.observaciones) : '',
  ].filter(Boolean);

  const mediaUrls = (item.imagenes ?? [])
    .map((image) => (image?.url ?? '').trim())
    .filter(Boolean)
    .map(absoluteImageUrl);

  return {
    externalId: String(item.identificador ?? item.id ?? index),
    title: title || `Lote Tropeando ${item.numero ?? item.id}`,
    description: detailBits.join(' • '),
    breed: raza || undefined,
    category: categoria || undefined,
    sex: categoria || undefined,
    quantity: quantity > 0 ? quantity : undefined,
    weightKg,
    ageLabel: item.edad,
    price: priceOnRequest ? undefined : price,
    priceOnRequest,
    currency: 'PYG',
    priceUnit: 'cabeca',
    city: cityRaw || undefined,
    state: department || undefined,
    country: 'PY',
    farmName: est.nombre ? cleanText(est.nombre) : undefined,
    auctionHouse: 'Tropeando',
    lotNumber: item.numero ? String(item.numero) : undefined,
    auctionStatus: statusOf(item),
    sourceType: 'leilao',
    mediaUrls,
    healthNotes:
      [item.sanitacion, item.libercVacAftosa]
        .filter(Boolean)
        .map((text) => cleanText(text))
        .join(' • ') || undefined,
    rawUrl: `${SITE}/subastas/${item.identificador ?? item.id}`,
    rawDate: start && start.getTime() <= Date.now() ? start.toISOString() : undefined,
    eventAt: start ? start.toISOString() : undefined,
    expiresAt: end ? end.toISOString() : undefined,
  };
}


