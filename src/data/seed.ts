import type {
  AdBanner,
  Alert,
  AppNotification,
  Conversation,
  IngestionRun,
  LotComment,
  Message,
  PricePoint,
  Profile,
  SellerPost,
} from '../types';
import { SEED_LOTS } from './lots';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const now = () => Date.now();
const iso = (offsetMs: number) => new Date(now() - offsetMs).toISOString();

/**
 * Conta local do usuário. Começa vazia de propósito: nada de dados de exemplo —
 * nome/fazenda/@handle/e-mail são preenchidos pelo próprio usuário no perfil.
 */
export const ME_PROFILE: Profile = {
  id: 'p_me',
  name: '',
  type: 'produtor',
  country_code: 'BR',
  state: 'MS',
  city: 'Campo Grande',
  farm_name: '',
  avatar_seed: 'me',
  specialty: 'venda_gado',
  bio: '',
  handle: '',
  email: '',
  instagram: '',
  links: [],
  photos: [],
  is_verified: false,
  created_at: iso(120 * DAY),
};

export const SEED_PROFILES: Profile[] = [
  ME_PROFILE,
  {
    id: 'p_fazenda_boa_vista',
    name: 'Fazenda Boa Vista',
    type: 'produtor',
    country_code: 'BR',
    state: 'MS',
    city: 'Terenos',
    farm_name: 'Fazenda Boa Vista',
    avatar_seed: 'boa-vista',
    specialty: 'venda_gado',
    handle: 'boavista',
    bio: 'Cria e recria de Nelore em Terenos/MS. Leilões mensais.',
    breeds: ['Nelore'],
    production_cycles: ['Cria', 'Recria'],
    management_types: ['Pasto extensivo', 'Rotacionado'],
    cattle_breeds: ['Nelore'],
    is_verified: true,
    created_at: iso(400 * DAY),
  },
  {
    id: 'p_estancia_san_jose',
    name: 'Estancia San José',
    type: 'produtor',
    country_code: 'PY',
    state: 'Amambay',
    city: 'Pedro Juan Caballero',
    farm_name: 'Estancia San José',
    avatar_seed: 'san-jose',
    specialty: 'confinamento',
    handle: 'sanjose',
    bio: 'Confinamento e terminação em Pedro Juan Caballero, Paraguai.',
    breeds: ['Nelore', 'Brahman'],
    production_cycles: ['Recria e Engorda', 'Engorda/Terminação'],
    management_types: ['Confinamento', 'Semiconfinamento'],
    cattle_breeds: ['Nelore', 'Brahman'],
    is_verified: true,
    created_at: iso(320 * DAY),
  },
  {
    id: 'p_programa_leiloes',
    name: 'Programa Leilões',
    type: 'leiloeira',
    country_code: 'BR',
    state: 'MS',
    city: 'Campo Grande',
    avatar_seed: 'programa',
    specialty: 'leiloes',
    handle: 'programaleiloes',
    bio: 'Leiloeira oficial com transmissão ao vivo para MS, MT e GO.',
    is_verified: true,
    created_at: iso(600 * DAY),
  },
  {
    id: 'p_del_este',
    name: 'Consignataria del Este',
    type: 'leiloeira',
    country_code: 'PY',
    state: 'Alto Paraná',
    city: 'Ciudad del Este',
    avatar_seed: 'del-este',
    specialty: 'leiloes',
    handle: 'deleste',
    bio: 'Consignatária oficial no Alto Paraná. Remates e venda direta.',
    is_verified: true,
    created_at: iso(510 * DAY),
  },
];

export const SEED_POSTS: SellerPost[] = [
  {
    id: 'post_aviso_programa',
    author_profile_id: 'p_programa_leiloes',
    author_name: 'Programa Leilões',
    title: 'Leilão hoje às 20h • Nelore MS',
    body:
      'Abrimos o pátio às 18h para pesagem. Transmissão oficial pela leiloeira; o Arroboi só agrega a agenda e o chat do lote. Quem quiser o catálogo, chama no chat do anúncio.',
    media_urls: ['/media/nelore-bezerros-01.webp'],
    country_code: 'BR',
    state: 'MS',
    city: 'Campo Grande',
    created_at: iso(2 * HOUR),
    is_active: true,
    pinned: false,
  },
  {
    id: 'post_bastidor_boa_vista',
    author_profile_id: 'p_fazenda_boa_vista',
    author_name: 'Fazenda Boa Vista',
    title: 'Pesagem do lote de desmama',
    body:
      'Bezerros pesados hoje de manhã, média 198 kg. Vídeo novo no anúncio do lote e GTA saindo na segunda. Negociação direta, sem comissão do app.',
    media_urls: ['/media/nelore-lote-01.webp'],
    country_code: 'BR',
    state: 'MS',
    city: 'Terenos',
    created_at: iso(5 * HOUR),
    is_active: true,
    pinned: false,
  },
];

export const SEED_COMMENTS: LotComment[] = [
  {
    id: 'c1',
    lot_id: 'lot_br_1402',
    author_id: 'p_comprador_joao',
    author_name: 'João Prado',
    author_country: 'BR',
    body: 'Lote muito uniforme. Tem vídeo do lote atualizado de hoje?',
    created_at: iso(2 * HOUR),
    is_hidden: false,
    reports: 0,
  },
  {
    id: 'c2',
    lot_id: 'lot_br_1402',
    author_id: 'p_fazenda_boa_vista',
    author_name: 'Fazenda Boa Vista',
    author_country: 'BR',
    body: 'Temos sim, o vídeo está no anúncio. Pesagem oficial amanhã às 8h.',
    created_at: iso(90 * 60 * 1000),
    is_hidden: false,
    reports: 0,
  },
  {
    id: 'c3',
    lot_id: 'lot_br_1402',
    author_id: 'p_comprador_ana',
    author_name: 'Ana Meireles',
    author_country: 'BR',
    body: 'Frete para Campo Grande está incluso no valor do lance?',
    created_at: iso(35 * 60 * 1000),
    is_hidden: false,
    reports: 0,
  },
  {
    id: 'c4',
    lot_id: 'lot_py_san_jose',
    author_id: 'p_comprador_carlos',
    author_name: 'Carlos Benítez',
    author_country: 'PY',
    body: 'Los novillos están listos para SENACSA? Necesito guía para exportación.',
    created_at: iso(4 * HOUR),
    is_hidden: false,
    reports: 0,
  },
  {
    id: 'c5',
    lot_id: 'lot_py_san_jose',
    author_id: 'p_estancia_san_jose',
    author_name: 'Estancia San José',
    author_country: 'PY',
    body: 'Sí, documentación completa. Podemos enviar el video actualizado por el chat.',
    created_at: iso(3 * HOUR),
    is_hidden: false,
    reports: 0,
  },
];

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv_1',
    lot_id: 'lot_br_1402',
    lot_title: '120 Bezerros Nelore Machos • Desmama',
    lot_media: '/media/nelore-bezerros-01.webp',
    participant_id: 'p_fazenda_boa_vista',
    participant_name: 'Fazenda Boa Vista',
    participant_country: 'BR',
    last_message: 'Temos vídeo atualizado, acabei de enviar no anúncio.',
    last_message_at: iso(50 * 60 * 1000),
    unread: 1,
    blocked: false,
    reported: false,
  },
  {
    id: 'conv_2',
    lot_id: 'lot_py_san_jose',
    lot_title: '80 Novillos Nelore • Confinamento',
    lot_media: '/media/nelore-touro-02.webp',
    participant_id: 'p_estancia_san_jose',
    participant_name: 'Estancia San José',
    participant_country: 'PY',
    last_message: 'Podemos cerrar a US$ 515 por cabeza si retiras esta semana.',
    last_message_at: iso(6 * HOUR),
    unread: 0,
    blocked: false,
    reported: false,
  },
];

export const SEED_MESSAGES: Record<string, Message[]> = {
  conv_1: [
    {
      id: 'm1',
      conversation_id: 'conv_1',
      sender_id: 'p_me',
      sender_name: 'Você',
      body: 'Boa tarde! O lote #1402 ainda está disponível?',
      created_at: iso(3 * HOUR),
      kind: 'text',
    },
    {
      id: 'm2',
      conversation_id: 'conv_1',
      sender_id: 'p_fazenda_boa_vista',
      sender_name: 'Fazenda Boa Vista',
      body: 'Boa tarde! Sim, entra no leilão hoje às 20h.',
      created_at: iso(2.5 * HOUR),
      kind: 'text',
    },
    {
      id: 'm3',
      conversation_id: 'conv_1',
      sender_id: 'p_me',
      sender_name: 'Você',
      body: 'Tem vídeo atualizado?',
      created_at: iso(2 * HOUR),
      kind: 'quick_reply',
    },
    {
      id: 'm4',
      conversation_id: 'conv_1',
      sender_id: 'p_fazenda_boa_vista',
      sender_name: 'Fazenda Boa Vista',
      body: 'Temos vídeo atualizado, acabei de enviar no anúncio.',
      created_at: iso(50 * 60 * 1000),
      kind: 'text',
    },
  ],
  conv_2: [
    {
      id: 'm5',
      conversation_id: 'conv_2',
      sender_id: 'p_me',
      sender_name: 'Você',
      body: 'Aceita troca ou prazo?',
      created_at: iso(8 * HOUR),
      kind: 'quick_reply',
    },
    {
      id: 'm6',
      conversation_id: 'conv_2',
      sender_id: 'p_estancia_san_jose',
      sender_name: 'Estancia San José',
      body: 'Podemos cerrar a US$ 515 por cabeza si retiras esta semana.',
      created_at: iso(6 * HOUR),
      kind: 'text',
    },
  ],
};

/**
 * Banner de casa: sem anunciante fictício, sem preço e sem plano.
 * O CTA leva para a página de contato (WhatsApp/e-mail oficiais).
 */
export const SEED_BANNERS: AdBanner[] = [
  {
    id: 'banner_house_parceria',
    title: 'Sua marca no feed do Arroboi',
    description:
      'Patrocínio e destaque são combinados direto com a equipe, sem plano nem cobrança automática. Fale no WhatsApp oficial (•••• 3131).',
    cta: 'Falar sobre patrocínio',
    href: '/comercial',
    advertiser: 'Arroboi',
    category: 'leiloeira',
    country_code: 'ALL',
    is_active: true,
    sponsor_tier: null,
    impressions: 0,
    clicks: 0,
  },
];

const PRICE_SERIES: {
  country_code: PricePoint['country_code'];
  state: string;
  category: PricePoint['category'];
  currency: PricePoint['currency'];
  base: number;
}[] = [
  // ---- Gado de corte -------------------------------------------------------
  { country_code: 'BR', state: 'MS', category: 'desmama', currency: 'BRL', base: 2380 },
  // boi_gordo em R$/@ (a UI rotula a unidade pela categoria — ver lib/prices.ts).
  { country_code: 'BR', state: 'MS', category: 'boi_gordo', currency: 'BRL', base: 328 },
  { country_code: 'BR', state: 'MS', category: 'novilha', currency: 'BRL', base: 3650 },
  { country_code: 'BR', state: 'MT', category: 'bezerro', currency: 'BRL', base: 2250 },
  { country_code: 'PY', state: 'Amambay', category: 'novilho', currency: 'USD', base: 505 },
  { country_code: 'PY', state: 'Concepción', category: 'confinamento', currency: 'USD', base: 665 },
  { country_code: 'PY', state: 'Boquerón', category: 'vaca_invernada', currency: 'USD', base: 420 },
  // ---- Leiteira (referência: vaca leiteira, R$/cabeça) ---------------------
  { country_code: 'BR', state: 'MS', category: 'leite', currency: 'BRL', base: 6400 },
  // ---- Matrizes / recria (referência: matriz, R$/cabeça) -------------------
  { country_code: 'BR', state: 'MS', category: 'matriz', currency: 'BRL', base: 4200 },
  // ---- Genética e reprodução (referência: reprodutor R$/cab, sêmen R$/dose) -
  { country_code: 'BR', state: 'MS', category: 'touro', currency: 'BRL', base: 9800 },
  { country_code: 'BR', state: 'MS', category: 'semen', currency: 'BRL', base: 42 },
];

export const SEED_PRICE_HISTORY: PricePoint[] = PRICE_SERIES.flatMap((series, si) =>
  Array.from({ length: 12 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (11 - index));
    const drift = 1 + (index - 6) * 0.006 + Math.sin((index + si) * 1.1) * 0.025;
    const local = Math.round(series.base * drift * 100) / 100;
    return {
      id: `ph_${series.country_code}_${series.state}_${series.category}_${index}`,
      country_code: series.country_code,
      state: series.state,
      category: series.category,
      month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      avg_price_brl: Math.round(local * (series.currency === 'USD' ? 5.45 : 1)),
      avg_price_local: local,
      currency: series.currency,
      sample_size: 24 + ((index * 7 + si * 3) % 40),
    };
  }),
);

export const SEED_ALERTS: Alert[] = [
  {
    id: 'alert_1',
    profile_id: 'p_me',
    label: 'Bezerros Nelore até 150 km',
    query: 'bezerro nelore',
    country_code: 'ALL',
    state: 'MS',
    radius_km: 150,
    category: 'desmama',
    max_price: 2600,
    created_at: iso(3 * DAY),
    is_active: true,
  },
  {
    id: 'alert_2',
    profile_id: 'p_me',
    label: 'Novilhos no Paraguai',
    query: 'novilho',
    country_code: 'PY',
    state: null,
    radius_km: null,
    category: 'novilho',
    max_price: null,
    created_at: iso(9 * DAY),
    is_active: true,
  },
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n1',
    title: 'Leilão ao vivo começou',
    body: 'Lote #1402 • 120 Bezerros Nelore em Terenos/MS.',
    kind: 'auction',
    lot_id: 'lot_br_1402',
    created_at: iso(18 * 60 * 1000),
    read: false,
  },
  {
    id: 'n2',
    title: 'Nova mensagem',
    body: 'Fazenda Boa Vista respondeu no chat do lote #1402.',
    kind: 'message',
    lot_id: 'lot_br_1402',
    created_at: iso(50 * 60 * 1000),
    read: false,
  },
  {
    id: 'n3',
    title: 'Alerta de preço',
    body: 'Novilhos Nelore no Paraguai com preço médio 2,1% abaixo do mês passado.',
    kind: 'price',
    lot_id: 'lot_py_san_jose',
    created_at: iso(7 * HOUR),
    read: true,
  },
];

export const SEED_INGESTION_RUNS: IngestionRun[] = [
  {
    id: 'run_1',
    connector_name: 'programa-leiloes-br',
    country_code: 'BR',
    started_at: iso(2 * HOUR),
    finished_at: iso(2 * HOUR - 94 * 1000),
    items_found: 38,
    items_inserted: 4,
    items_updated: 11,
    errors_count: 0,
    status: 'success',
    notes: 'HTML estático + paginação',
  },
  {
    id: 'run_2',
    connector_name: 'consignataria-del-este-py',
    country_code: 'PY',
    started_at: iso(3 * HOUR),
    finished_at: iso(3 * HOUR - 61 * 1000),
    items_found: 21,
    items_inserted: 2,
    items_updated: 6,
    errors_count: 1,
    status: 'partial',
    notes: 'Fallback Playwright usado em 2 páginas SPA',
  },
  {
    id: 'run_3',
    connector_name: 'leiloeira-vale-parana-br',
    country_code: 'BR',
    started_at: iso(9 * HOUR),
    finished_at: iso(9 * HOUR - 40 * 1000),
    items_found: 17,
    items_inserted: 1,
    items_updated: 3,
    errors_count: 2,
    status: 'partial',
    notes: '2 anúncios descartados sem localização válida',
  },
  {
    id: 'run_4',
    connector_name: 'ganadera-concepcion-py',
    country_code: 'PY',
    started_at: iso(20 * HOUR),
    finished_at: iso(20 * HOUR - 12 * 1000),
    items_found: 9,
    items_inserted: 0,
    items_updated: 2,
    errors_count: 0,
    status: 'success',
    notes: 'API interna JSON',
  },
];

export const SEED_LOTS_COUNT_TEXT = String(SEED_LOTS.length);
