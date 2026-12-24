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
  /** Data/hora real do leilão (ISO) — vira `lots.event_at`. */
  eventAt?: string;
  /** Validade/fim do lote (ISO) — vira `lots.expires_at`. */
  expiresAt?: string;
  /** Anúncio "a combinar": aceita preço 0 e marca `price_on_request`. */
  priceOnRequest?: boolean;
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
  price_on_request?: boolean;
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
  event_at: string | null;
  expires_at: string | null;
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

export type ConnectorRunResult = {
  connector: string;
  country_code: CountryCode;
  items_found: number;
  items_inserted: number;
  items_updated: number;
  items_dropped: number;
  errors: string[];
  /** `success` | `partial` | `failed` (é o que vai para `ingestion_runs.status`). */
  status: 'success' | 'partial' | 'failed';
  /**
   * Motivo classificado para o relatório por fonte:
   *  - `ok`: coletou, normalizou e gravou (ou simularia gravar) sem erro;
   *  - `descartados`: tudo rodou, mas houve descarte de qualidade;
   *  - `parcial`: coletou parte e falhou/descartou parte;
   *  - `bloqueada`: 401/403/robots.txt/sem permissão;
   *  - `timeout`: a fonte estourou `ARROBOI_CONNECTOR_TIMEOUT_MS`;
   *  - `parse_error`: HTML/JSON mudou de formato ou veio vazio;
   *  - `erro`: qualquer outra falha (rede, 429 esgotado, 5xx).
   */
  outcome: RunOutcome;
  duration_ms: number;
  drops: DroppedLot[];
};

export type RunOutcome =
  | 'ok'
  | 'descartados'
  | 'parcial'
  | 'bloqueada'
  | 'timeout'
  | 'parse_error'
  /** Fonte respondeu 200 mas o extrator não achou nenhum item (seletor quebrado). */
  | 'empty_source'
  | 'erro';
