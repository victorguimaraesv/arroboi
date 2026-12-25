export type CountryCode = 'BR' | 'PY';
export type CurrencyCode = 'BRL' | 'USD' | 'PYG';
export type SourceType = 'leilao' | 'venda_direta';
export type AuctionStatus = 'live' | 'upcoming' | 'closed';
export type PriceUnit = 'cabeca' | 'arroba' | 'dose' | 'partida';
export type ProfileType = 'produtor' | 'comprador' | 'corretor' | 'leiloeira';

/** Especialidade exibida no perfil do vendedor. */
export type SellerSpecialty =
  | 'venda_gado'
  | 'leiloes'
  | 'genetica'
  | 'leite'
  | 'confinamento'
  | 'frete';

/**
 * Atuação na cadeia pecuária (rede social profissional).
 * O catálogo de rótulos fica em `data/professions.ts` — incluir uma categoria
 * nova lá já libera a opção na UI sem mexer neste tipo em vários lugares.
 */
export type ProfessionId =
  | 'produtor_rural'
  | 'vendedor_assessor'
  | 'leiloeiro'
  | 'motorista_boiadeiro'
  | 'transportador'
  | 'peao_tratador'
  | 'capataz_gerente'
  | 'veterinario'
  | 'zootecnista'
  | 'agronomo'
  | 'confinamento'
  | 'nutricao_mineral'
  | 'corretor_gado'
  | 'servicos_maquinas';

export type LotCategory =
  | 'bezerro'
  | 'desmama'
  | 'boi_gordo'
  | 'novilho'
  | 'novilha'
  | 'vaca_invernada'
  | 'touro_po'
  | 'touro'
  | 'matriz'
  | 'semen'
  | 'leite'
  | 'confinamento'
  | 'pequeno_lote';

export type GeneticType = 'touro' | 'matriz' | 'semen';
export type ReproductiveStatus = 'vazia' | 'prenhe' | 'parida';
export type SemenType = 'convencional' | 'sexado';
export type FeedSort = 'recent' | 'price_asc' | 'price_desc' | 'views' | 'engagement';
export type FeedModality = 'all' | 'leilao' | 'venda_direta' | 'genetica';

export interface Lot {
  id: string;
  title: string;
  description: string;
  category: LotCategory;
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
  /** Quando o vendedor prefere combinar o preço no contato. */
  price_on_request?: boolean;
  country_code: CountryCode;
  state: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
  farm_name?: string;
  source_type: SourceType;
  origin: string;
  auction_house?: string;
  lot_number?: string;
  auction_status?: AuctionStatus;
  next_lot_minutes?: number;
  media_urls: string[];
  video_url?: string;
  health_notes: string;
  is_featured: boolean;
  featured_until: string | null;
  is_sponsored: boolean;
  sponsor_tier: 'bronze' | 'prata' | 'ouro' | null;
  views_count: number;
  likes_count: number;
  comments_count: number;
  owner_profile_id: string | null;
  owner_name: string;
  whatsapp?: string;
  /** Data/hora do leilão (ISO). Leilões sem data usam created_at. */
  event_at?: string | null;
  /** Fim da validade do anúncio (ISO). Vendas diretas vencem em 60 dias por padrão. */
  expires_at?: string | null;
  freight_brl_per_head?: number;
  created_at: string;
  last_seen_at: string;
  is_active: boolean;
  source_hash: string;
  raw_source_url: string;
  live_url?: string;
  genetic_type?: GeneticType;
  registration?: string;
  reproductive_status?: ReproductiveStatus;
  dg_note?: string;
  semen_bull?: string;
  semen_type?: SemenType;
  semen_doses?: number;
  semen_shipping?: boolean;
}

export interface Profile {
  id: string;
  /** Nome de exibição (pessoa ou fazenda). */
  name: string;
  type: ProfileType;
  country_code: CountryCode;
  state: string;
  city: string;
  farm_name?: string;
  whatsapp?: string;
  avatar_seed: string;
  avatar_url?: string;
  cover_url?: string;
  specialty?: SellerSpecialty;
  /**
   * Atuação na cadeia pecuária: `[principal, secundária?]`.
   * Índice 0 é a atuação principal exibida no badge do perfil.
   * Persistido localmente (localStorage) até existir coluna no Supabase —
   * `specialty` continua sincronizado como valor equivalente do banco.
   */
  professions?: ProfessionId[];
  /** Raças em destaque no perfil (catálogo em `src/data/breeds.ts`). */
  breeds?: string[];
  /**
   * Identidade profissional do Produtor Rural (catálogo em `src/data/ruralProfile.ts`).
   * Persistido em `profiles.production_cycles / management_types / cattle_breeds`
   * (migration 20261226). Só aparece para quem tem "Produtor Rural" na atuação.
   */
  production_cycles?: string[];
  management_types?: string[];
  cattle_breeds?: string[];
  bio?: string;
  /** `@usuario` único (minúsculas, números, `.` e `_`). */
  handle?: string;
  /** E-mail da conta (login por link mágico no Supabase ou sessão local). */
  email?: string;
  instagram?: string;
  /** Links/redes adicionais (site, YouTube, Facebook...). */
  links?: string[];
  /** Galeria de fotos dos animais. */
  photos?: string[];
  is_verified: boolean;
  created_at: string;
}

/** Categorias de grupo/comunidade do fórum. */
export type GroupCategory =
  | 'nelore'
  | 'guzera'
  | 'leiloes'
  | 'confinamento'
  | 'transporte'
  | 'fronteira'
  | 'nutricao'
  | 'geral';

export type GroupVisibility = 'publico' | 'privado';

export interface CommunityGroup {
  id: string;
  name: string;
  description: string;
  category: GroupCategory;
  visibility: GroupVisibility;
  owner_profile_id: string;
  owner_handle: string;
  created_at: string;
}

export interface GroupMember {
  group_id: string;
  profile_id: string;
  handle: string;
  joined_at: string;
}

export interface GroupTopic {
  id: string;
  group_id: string;
  title: string;
  body: string;
  category: GroupCategory;
  photo_url?: string;
  author_profile_id: string;
  author_handle: string;
  created_at: string;
}

export interface GroupReply {
  id: string;
  topic_id: string;
  body: string;
  author_profile_id: string;
  author_handle: string;
  created_at: string;
}

/**
 * Publicação do vendedor no feed que não é um lote: aviso, bastidor,
 * convite de leilão ou atualização de venda. Fica no perfil e no feed.
 */
export interface SellerPost {
  id: string;
  author_profile_id: string;
  author_name: string;
  author_whatsapp?: string;
  title: string;
  body: string;
  media_urls: string[];
  country_code: CountryCode;
  state: string;
  city: string;
  created_at: string;
  is_active: boolean;
  pinned: boolean;
}

export interface LotComment {
  id: string;
  lot_id: string;
  author_id: string;
  author_name: string;
  author_country: CountryCode;
  body: string;
  created_at: string;
  is_hidden: boolean;
  reports: number;
}

export interface Conversation {
  id: string;
  /** Lote da conversa; nulo em conversa direta (perfil <-> perfil). */
  lot_id: string | null;
  /** `lot` = chat do anúncio (padrão); `direct` = conversa entre perfis. */
  kind?: 'lot' | 'direct';
  lot_title: string;
  lot_media: string;
  participant_id: string;
  participant_name: string;
  participant_country: CountryCode;
  buyer_id?: string;
  last_message: string;
  last_message_at: string;
  unread: number;
  blocked: boolean;
  reported: boolean;
}

/** Tipo do anexo de uma mensagem direta (migration 20261228). */
export type MessageMediaType = 'image' | 'video' | 'file';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  /** Foto/anexo da mensagem (bucket `message-media`). */
  media_url?: string | null;
  media_type?: MessageMediaType | null;
  created_at: string;
  kind: 'text' | 'quick_reply' | 'system';
}

/**
 * Sugestão de conexão ranqueada (tags em comum + sinergia de cadeia + praça).
 * O selo `reason` é curto, ex.: "Nelore · RIP · MS".
 */
export interface ProfileSuggestion {
  profile: Profile;
  score: number;
  reason: string;
  shared: string[];
}

export interface AdBanner {
  id: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  advertiser: string;
  category: 'leiloeira' | 'frete' | 'nutricao' | 'banco' | 'seguro' | 'consignataria';
  country_code: CountryCode | 'ALL';
  is_active: boolean;
  /** Tier comercial desativado: nada é vendido. Fica nulo. */
  sponsor_tier: 'bronze' | 'prata' | 'ouro' | null;
  impressions: number;
  clicks: number;
}

export interface PricePoint {
  id: string;
  country_code: CountryCode;
  state: string;
  category: LotCategory;
  month: string; // YYYY-MM
  avg_price_brl: number;
  avg_price_local: number;
  currency: CurrencyCode;
  sample_size: number;
}

export interface Alert {
  id: string;
  profile_id: string;
  label: string;
  query: string;
  country_code: CountryCode | 'ALL';
  state: string | null;
  radius_km: number | null;
  category: LotCategory | null;
  max_price: number | null;
  created_at: string;
  is_active: boolean;
}

export interface LeadEvent {
  id: string;
  lot_id: string | null;
  banner_id: string | null;
  profile_id: string | null;
  event_type: LeadEventType;
  country_code: CountryCode | null;
  created_at: string;
}

export type LeadEventType =
  | 'whatsapp_click'
  | 'broadcast_click'
  | 'chat_started'
  | 'ai_consult'
  | 'banner_impression'
  | 'banner_click'
  | 'lot_view'
  | 'bid_intent'
  | 'install_prompt'
  | 'commercial_interest'
  | 'boost_interest';

export interface IngestionRun {
  id: string;
  connector_name: string;
  country_code: CountryCode;
  started_at: string;
  finished_at: string | null;
  items_found: number;
  items_inserted: number;
  items_updated: number;
  errors_count: number;
  status: 'success' | 'partial' | 'failed' | 'running';
  notes?: string;
}

export type CountryScope = 'ALL' | 'BR' | 'PY';
export type LocationScope = 'all' | 'near' | 'state' | 'city';

export interface LocationFilter {
  country: CountryScope;
  scope: LocationScope;
  state: string | null;
  city: string | null;
  radiusKm: number;
  lat: number;
  lng: number;
  source: 'manual' | 'gps' | 'default';
  label: string;
  /** exact = cidade curada; state = município IBGE com coordenada aproximada. */
  precision?: 'exact' | 'state' | 'default';
}

export interface LotFilters {
  query: string;
  country: CountryScope;
  category: LotCategory | 'all';
  sourceType: SourceType | 'all';
  onlyActiveAuctions: boolean;
  maxPriceBrl: number | null;
  minPriceBrl?: number | null;
  sort?: FeedSort;
  modality?: FeedModality;
  location: LocationFilter;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: 'auction' | 'price' | 'message' | 'system';
  lot_id?: string;
  created_at: string;
  read: boolean;
}

export type NewsTheme =
  | 'mercado'
  | 'genetica'
  | 'sanidade'
  | 'leiloes'
  | 'pracas'
  | 'clima'
  | 'manejo'
  | 'leite'
  | 'tecnologia';

export interface NewsItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  theme: NewsTheme;
  country_code: CountryCode | 'ALL';
  source_name: string;
  /** Selo curto do portal, ex.: `ABCZ`, `Portal DBO`, `Globo Rural`. */
  source_badge?: string;
  /** Identificador do portal em `data/newsSources.ts` (ex.: `abcz`). */
  source_id?: string;
  source_url?: string;
  published_at: string;
  reading_minutes: number;
  /** Linha de crédito exibida no card e na matéria: `Redação Arroboi`. */
  credit?: string;
  /** Parágrafos extras da curadoria. Itens ao vivo podem vir só com o resumo. */
  body?: string[];
  /** true quando veio da leitura ao vivo dos portais (RSS/HTML) nesta sessão. */
  live?: boolean;
}

export interface AiToolTrace {
  name: 'search_lots' | 'estimate_freight' | 'get_region_average' | 'search_news';
  args: Record<string, unknown>;
  summary: string;
}

export interface AiAnswer {
  text: string;
  toolCalls: AiToolTrace[];
  lots: Lot[];
  news?: NewsItem[];
  source: 'openai' | 'local';
}

/**
 * Visita ao perfil (`profile_views`): uma linha por (perfil, visitante) com
 * contador e última visita. Só o dono do perfil lê essas linhas.
 */
export interface ProfileView {
  profile_id: string;
  viewer_id: string;
  views_count: number;
  first_viewed_at: string;
  last_viewed_at: string;
}
