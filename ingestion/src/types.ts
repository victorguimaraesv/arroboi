export type CountryCode = 'BR' | 'PY';
export type CurrencyCode = 'BRL' | 'USD' | 'PYG';
export type AuctionStatus = 'live' | 'upcoming' | 'closed';
export type SourceType = 'leilao' | 'venda_direta';
export type PriceUnit = 'cabeca' | 'arroba';

/**
 * Registro bruto como sai do conector, antes de qualquer limpeza.
 * Pode vir com textos em PT/ES, pesos em kg ou @, moeda local, etc.
 */
export interface RawLot {
  externalId?: string;
  title: string;
  description?: string;
  breed?: string;
  category?: string;
  sex?: string;
  quantity?: number | string;
  weightKg?: number | string;
  weightArrobas?: number | string;
  ageMonths?: number | string;
  ageLabel?: string;
  price?: number | string;
  currency?: string;
  priceUnit?: string;
  city?: string;
  state?: string;
  country: CountryCode;
  farmName?: string;
  auctionHouse?: string;
  lotNumber?: string;
  auctionStatus?: string;
  sourceType?: SourceType;
  mediaUrls?: string[];
  healthNotes?: string;
  rawUrl?: string;
  rawDate?: string;
}

/** Lote normalizado e validado, pronto para dedupe e persistência. */
export interface NormalizedLot {
  external_id: string;
  source_hash: string;
  title: string;
  description: string;
  category: string;
  category_label: string;
  breed: string;
  sex: 'macho' | 'femea' | 'misto';
  quantity: number;
  avg_weight_kg: number;
  age_months: number;
  price: number;
  price_unit: PriceUnit;
  currency: CurrencyCode;
  price_brl_est: number;
  country_code: CountryCode;
  state: string;
  city: string;
  region: string;
  lat: number | null;
  lng: number | null;
  farm_name: string | null;
  source_type: SourceType;
  origin: string;
  auction_house: string | null;
  lot_number: string | null;
  auction_status: AuctionStatus | null;
  next_lot_minutes: number | null;
  media_urls: string[];
  video_url: string | null;
  health_notes: string;
  is_featured: boolean;
  featured_until: string | null;
  is_sponsored: boolean;
  sponsor_tier: string | null;
  views_count: number;
  likes_count: number;
  comments_count: number;
  owner_profile_id: string | null;
  owner_name: string;
  whatsapp: string | null;
  freight_brl_per_head: number | null;
  is_active: boolean;
  missing_runs: number;
  raw_source_url: string;
  created_at: string;
  last_seen_at: string;
}

export type DropReason =
  | 'sem_localizacao'
  | 'preco_invalido'
  | 'quantidade_invalida'
  | 'peso_invalido'
  | 'titulo_vazio'
  | 'fora_do_escopo';

export interface DroppedLot {
  title: string;
  raw: RawLot;
  reason: DropReason;
  detail: string;
}

export interface ConnectorRunResult {
  connector: string;
  country_code: CountryCode;
  items_found: number;
  items_inserted: number;
  items_updated: number;
  items_dropped: number;
  errors: string[];
  status: 'success' | 'partial' | 'failed';
  duration_ms: number;
  drops: DroppedLot[];
}
