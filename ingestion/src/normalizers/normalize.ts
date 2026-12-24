import type {
  AuctionStatus,
  DroppedLot,
  NormalizedLot,
  RawLot,
  SourceType,
} from '../types';
import { buildSourceHash } from '../core/dedupe';
import { normalizeBreed, normalizeSex } from './breeds';
import { CATEGORY_LABELS, normalizeCategory } from './categories';
import { priceToBrl, parsePrice, normalizePriceUnit } from './currency';
import { coordinatesFor } from './geo';
import { cleanText, deburr, normalizeState, titleCaseCity } from './text';
import { normalizeAgeMonths, normalizeQuantity, normalizeWeight } from './units';
// Fallback de mídia determinístico (mesmas pools/hash do app: src/lib/media.ts).
import { fallbackMediaFor } from './media';

function normalizeAuctionStatus(value: string | undefined, sourceType: SourceType): AuctionStatus | null {
  const raw = deburr(value ?? '');
  if (!raw) return sourceType === 'leilao' ? 'upcoming' : null;
  if (/(ao vivo|live|en vivo|abierto|em andamento)/.test(raw)) return 'live';
  if (/(breve|proximo|proximamente|em breve|agenda|upcoming)/.test(raw)) return 'upcoming';
  if (/(encerrado|finalizado|closed|terminado)/.test(raw)) return 'closed';
  return sourceType === 'leilao' ? 'upcoming' : null;
}

export function normalizeRawLot(
  connector: string,
  raw: RawLot,
): { lot: NormalizedLot; drop?: undefined } | { lot?: undefined; drop: DroppedLot } {
  const title = cleanText(raw.title);
  if (!title || title.length < 5) {
    return { drop: { title: raw.title, raw, reason: 'titulo_vazio', detail: 'título ausente/curto' } };
  }

  const state = normalizeState(raw.state, raw.country);
  const city = titleCaseCity(cleanText(raw.city ?? ''));
  if (!state || !city) {
    return {
      drop: {
        title,
        raw,
        reason: 'sem_localizacao',
        detail: `estado="${raw.state ?? ''}" cidade="${raw.city ?? ''}"`,
      },
    };
  }

  const parsedPrice = parsePrice({
    price: raw.price,
    currency: raw.currency,
    text: `${raw.title} ${raw.description ?? ''}`,
  });
  // "A combinar": aceita anúncio sem preço (price 0 + price_on_request).
  const priceOnRequest = Boolean(raw.priceOnRequest);
  const price = parsedPrice.price ?? 0;
  if (!priceOnRequest) {
    if (!price || !Number.isFinite(price) || price <= 0 || price > 1_000_000_000) {
      return {
        drop: { title, raw, reason: 'preco_invalido', detail: `price=${String(raw.price)}` },
      };
    }
  }
  const currency = parsedPrice.currency;
  let priceUnit = normalizePriceUnit(raw.priceUnit);

  const quantity = normalizeQuantity({ quantity: raw.quantity, text: `${raw.title} ${raw.description ?? ''}` });
  if (!quantity || quantity < 1 || quantity > 100_000) {
    return {
      drop: { title, raw, reason: 'quantidade_invalida', detail: `quantity=${String(raw.quantity)}` },
    };
  }

  const category = normalizeCategory({
    declared: raw.category,
    title: raw.title,
    description: raw.description,
    quantity,
    weightKg: Number(raw.weightKg) || undefined,
  });

  const weight = normalizeWeight({
    weightKg: raw.weightKg,
    weightArrobas: raw.weightArrobas,
    text: `${raw.title} ${raw.description ?? ''}`,
    fallbackCategory: category.category,
  });
  // Boi gordo é cotado por arroba. Se a fonte não informou "@" e o valor é de
  // arroba (<= 1000), corrige a unidade; preço por cabeça (milhares) fica como
  // `cabeca`. Sem isso, a série `boi_gordo` do `price_history` misturaria R$/@
  // com R$/cab. no mesmo bucket.
  if (priceUnit === 'cabeca' && category.category === 'boi_gordo' && price > 0 && price <= 1000) {
    priceUnit = 'arroba';
  }
  if (weight.weightKg < 40 || weight.weightKg > 2000) {
    return {
      drop: {
        title,
        raw,
        reason: 'peso_invalido',
        detail: `${weight.weightKg} kg (${weight.source})`,
      },
    };
  }

  const sourceType: SourceType =
    raw.sourceType ?? (raw.auctionHouse ? 'leilao' : 'venda_direta');
  const coords = coordinatesFor(city, state);
  const now = new Date();
  const createdAt = raw.rawDate && !Number.isNaN(new Date(raw.rawDate).getTime())
    ? new Date(raw.rawDate).toISOString()
    : now.toISOString();
  const eventAt =
    raw.eventAt && !Number.isNaN(new Date(raw.eventAt).getTime())
      ? new Date(raw.eventAt).toISOString()
      : null;
  const expiresAt =
    raw.expiresAt && !Number.isNaN(new Date(raw.expiresAt).getTime())
      ? new Date(raw.expiresAt).toISOString()
      : null;
  const media =
    raw.mediaUrls?.filter(Boolean).slice(0, 4) ??
    [];
  // Fallback determinístico (FNV-1a de source_id + id/url/título, pool por
  // faixa de quantidade × categoria) — espelha a escolha de capa do app.
  const fallbackMedia = fallbackMediaFor({
    sourceId: connector,
    externalId: raw.externalId,
    rawUrl: raw.rawUrl,
    title,
    category: category.category,
    quantity,
    breed: normalizeBreed(raw.breed ?? title),
  });

  const lot: NormalizedLot = {
    external_id: raw.externalId ?? '',
    source_hash: buildSourceHash(connector, raw.country, raw),
    title,
    description: cleanText(raw.description) || `${title} — ${category.label} em ${city}/${state}.`,
    category: category.category,
    category_label: CATEGORY_LABELS[category.category],
    breed: normalizeBreed(raw.breed ?? title),
    sex: normalizeSex(raw.sex ?? title),
    quantity,
    avg_weight_kg: weight.weightKg,
    age_months: normalizeAgeMonths({
      ageMonths: raw.ageMonths,
      ageLabel: raw.ageLabel,
      fallbackCategory: category.category,
    }),
    price,
    price_on_request: priceOnRequest,
    price_unit: priceUnit,
    currency,
    price_brl_est: priceOnRequest ? 0 : priceToBrl(price, currency),
    country_code: raw.country,
    state,
    city,
    region: state,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    farm_name: cleanText(raw.farmName ?? '') || null,
    source_type: sourceType,
    origin: connector,
    auction_house: cleanText(raw.auctionHouse ?? '') || null,
    lot_number: raw.lotNumber ? cleanText(raw.lotNumber) : null,
    auction_status: normalizeAuctionStatus(raw.auctionStatus, sourceType),
    next_lot_minutes: null,
    media_urls: media.length ? media : [fallbackMedia],
    video_url: media[1] ?? null,
    health_notes:
      cleanText(raw.healthNotes ?? '') ||
      (raw.country === 'BR'
        ? 'GTA, exames e laudos a confirmar com o vendedor/leiloeira.'
        : 'Guias e SENACSA a confirmar com o vendedor/consignatária.'),
    is_featured: false,
    featured_until: null,
    is_sponsored: false,
    sponsor_tier: null,
    views_count: 0,
    likes_count: 0,
    comments_count: 0,
    owner_profile_id: null,
    owner_name:
      cleanText(raw.farmName ?? '') ||
      cleanText(raw.auctionHouse ?? '') ||
      'Anunciante Arroboi',
    whatsapp: null,
    freight_brl_per_head: null,
    is_active: true,
    missing_runs: 0,
    raw_source_url: raw.rawUrl ?? '',
    event_at: eventAt,
    expires_at: expiresAt,
    created_at: createdAt,
    last_seen_at: now.toISOString(),
  };

  return { lot };
}
