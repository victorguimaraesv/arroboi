import type { CountryCode } from '../types';

export type SponsorSlot = 'feed_inline' | 'lot_detail_banner' | 'auction_header' | 'commercial_card';

export type SponsorCategory =
  | 'fazenda'
  | 'leiloeira'
  | 'confinamento'
  | 'frete'
  | 'nutricao_mineral';

export interface SponsorCreative {
  id: string;
  advertiser: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  category: SponsorCategory;
  countryCode: CountryCode | 'ALL';
  monogram: string;
  visual: 'brand_banner' | 'house';
  image?: string;
  imageAlt?: string;
  accent?: string;
  badge?: string;
  note?: string;
  isFictional?: boolean;
}

export interface PricePlan {
  id: string;
  name: string;
  priceLabel: string;
  cadence: string;
  summary: string;
  cta: string;
  mode: 'free' | 'pix' | 'interest';
  kind: 'seller' | 'lot' | 'buyer' | 'kit' | 'master';
  amountBrl: number | null;
  durationDays?: number;
  selfService: boolean;
}

export type BoostPlan = PricePlan;

export interface CommercialPlan {
  id: SponsorSlot;
  name: string;
  description: string;
  priceLabel: string;
}

/**
 * Exemplo fictício de criativo. Não representa uma fazenda real: serve para
 * mostrar o padrão visual de um banner de marca dentro do Arroboi.
 */
export const FAZENDA_GUIMARAES: SponsorCreative = {
  id: 'sponsor-fazenda-guimaraes-exemplo',
  advertiser: 'Fazenda Guimarães',
  title: 'Fazenda Guimarães',
  description:
    'Nelore PO, matrizes e lida de verdade. Uma marca de exemplo com brasão próprio, sem foto de lote e com leitura limpa no mobile.',
  cta: 'Quero um banner assim',
  href: '/comercial?plano=feed_inline&exemplo=fazenda-guimaraes',
  category: 'fazenda',
  countryCode: 'BR',
  monogram: 'FG',
  visual: 'brand_banner',
  image: '/media/banner-fazenda-guimaraes.svg',
  imageAlt: 'Banner ilustrado da Fazenda Guimarães, com brasão FG, louros e tipografia em verde, dourado e creme',
  accent: '#d6a84f',
  badge: 'EXEMPLO / FICTÍCIO',
  note: 'Simulação — não é anúncio de venda.',
  isFictional: true,
};

/** Slots de casa para leiloeiras, confinamentos, frete e nutrição mineral. */
export const HOUSE_SLOTS: SponsorCreative[] = [
  {
    id: 'sponsor-house-leiloeira',
    advertiser: 'Sua leiloeira',
    title: 'Sua leiloeira aqui',
    description: 'Agenda, transmissão e lotes com a mesma clareza do feed do Arroboi.',
    cta: 'Falar com comercial',
    href: '/comercial?segmento=leiloeira',
    category: 'leiloeira',
    countryCode: 'ALL',
    monogram: 'SL',
    visual: 'house',
  },
  {
    id: 'sponsor-house-confinamento',
    advertiser: 'Seu confinamento',
    title: 'Seu confinamento aqui',
    description: 'Mostre capacidade, dieta e lotes terminados para compradores de BR e PY.',
    cta: 'Falar com comercial',
    href: '/comercial?segmento=confinamento',
    category: 'confinamento',
    countryCode: 'ALL',
    monogram: 'SC',
    visual: 'house',
  },
  {
    id: 'sponsor-house-frete',
    advertiser: 'Seu frete boiadeiro',
    title: 'Seu frete aqui',
    description: 'Alcance quem está fechando lote e precisa de logística com documentação.',
    cta: 'Falar com comercial',
    href: '/comercial?segmento=frete',
    category: 'frete',
    countryCode: 'ALL',
    monogram: 'SF',
    visual: 'house',
  },
  {
    id: 'sponsor-house-nutricao',
    advertiser: 'Sua nutrição mineral',
    title: 'Sua nutrição aqui',
    description: 'Apresente suplementos, dietas e resultados para cria, recria e engorda.',
    cta: 'Falar com comercial',
    href: '/comercial?segmento=nutricao_mineral',
    category: 'nutricao_mineral',
    countryCode: 'ALL',
    monogram: 'SN',
    visual: 'house',
  },
];

export const PRICING_PLANS: PricePlan[] = [
  {
    id: 'anuncio_comum',
    name: 'Anúncio Comum (Vendedor)',
    priceLabel: 'Grátis',
    cadence: 'sem prazo',
    summary: 'Publique seu lote, receba chat/WhatsApp e negocie direto com o comprador.',
    cta: 'Publicar grátis',
    mode: 'free',
    kind: 'seller',
    amountBrl: 0,
    selfService: false,
  },
  {
    id: 'destaque_lote',
    name: 'Anúncio Único (Destaque de Lote)',
    priceLabel: 'R$ 59',
    cadence: '15 dias',
    summary: 'Selo DESTAQUE, prioridade no feed e mais exposição para um lote.',
    cta: 'Destacar com Pix',
    mode: 'pix',
    kind: 'lot',
    amountBrl: 59,
    durationDays: 15,
    selfService: true,
  },
  {
    id: 'comprador_7',
    name: 'Anúncio de Comprador • 7 dias',
    priceLabel: 'R$ 39',
    cadence: '7 dias',
    summary: 'Anúncio “Compro Gado” para compradores encontrarem sua demanda.',
    cta: 'Publicar compra',
    mode: 'pix',
    kind: 'buyer',
    amountBrl: 39,
    durationDays: 7,
    selfService: true,
  },
  {
    id: 'comprador_15',
    name: 'Anúncio de Comprador • 15 dias',
    priceLabel: 'R$ 69',
    cadence: '15 dias',
    summary: 'Mais tempo no ar para demandas de compra de gado e reposição.',
    cta: 'Publicar compra',
    mode: 'pix',
    kind: 'buyer',
    amountBrl: 69,
    durationDays: 15,
    selfService: true,
  },
  {
    id: 'kit_diario',
    name: 'Kit Diário (Sprint / Dia de Leilão)',
    priceLabel: 'R$ 149',
    cadence: 'por dia',
    summary: 'Pacote para dia de leilão, com slots comerciais e divulgação no feed.',
    cta: 'Contratar dia',
    mode: 'pix',
    kind: 'kit',
    amountBrl: 149,
    durationDays: 1,
    selfService: true,
  },
  {
    id: 'kit_semanal',
    name: 'Kit Semanal',
    priceLabel: 'R$ 490',
    cadence: 'por semana',
    summary: 'Presença comercial durante uma semana de leilões e negociações.',
    cta: 'Contratar semana',
    mode: 'pix',
    kind: 'kit',
    amountBrl: 490,
    durationDays: 7,
    selfService: true,
  },
  {
    id: 'kit_mensal',
    name: 'Kit Mensal',
    priceLabel: 'R$ 1.290',
    cadence: 'por mês',
    summary: 'Slots recorrentes e presença contínua para leiloeiras e empresas.',
    cta: 'Contratar mês',
    mode: 'pix',
    kind: 'kit',
    amountBrl: 1290,
    durationDays: 30,
    selfService: true,
  },
  {
    id: 'kit_anual',
    name: 'Kit Anual (12 meses)',
    priceLabel: 'R$ 11.900',
    cadence: 'por ano (~R$ 990/mês)',
    summary: 'Melhor custo para operação comercial contínua no Arroboi.',
    cta: 'Contratar ano',
    mode: 'pix',
    kind: 'kit',
    amountBrl: 11900,
    durationDays: 365,
    selfService: true,
  },
  {
    id: 'master_mensal',
    name: 'Patrocinador Master (Exclusivo)',
    priceLabel: 'R$ 3.900',
    cadence: 'por mês',
    summary: 'Marca master exclusiva no feed, agenda e pontos de decisão.',
    cta: 'Falar com comercial',
    mode: 'interest',
    kind: 'master',
    amountBrl: 3900,
    selfService: false,
  },
  {
    id: 'master_anual',
    name: 'Patrocinador Master • Anual',
    priceLabel: 'R$ 39.000',
    cadence: 'por ano',
    summary: 'Exclusividade master por 12 meses para uma marca parceira.',
    cta: 'Falar com comercial',
    mode: 'interest',
    kind: 'master',
    amountBrl: 39000,
    selfService: false,
  },
];

/** Planos self-service exibidos no fluxo de anúncio/perfil. */
export const BOOST_PLANS: BoostPlan[] = PRICING_PLANS.filter(
  (plan) => plan.selfService || plan.id === 'anuncio_comum',
);

export const COMMERCIAL_PLANS: CommercialPlan[] = [
  {
    id: 'feed_inline',
    name: 'Banner no feed',
    description: 'Criativo com foto real e legenda entre lotes, com limite de 1 a cada 6 anúncios.',
    priceLabel: 'Incluso nos kits',
  },
  {
    id: 'lot_detail_banner',
    name: 'Banner no detalhe do lote',
    description: 'Presença no momento de decisão de compra, abaixo da oferta.',
    priceLabel: 'Incluso nos kits',
  },
  {
    id: 'auction_header',
    name: 'Cabeçalho da agenda',
    description: 'Marca no topo da agenda de leilões ao vivo e próximos.',
    priceLabel: 'Incluso nos kits',
  },
  {
    id: 'commercial_card',
    name: 'Card comercial',
    description: 'Card de parceiro para leiloeira, confinamento, frete ou nutrição.',
    priceLabel: 'Incluso nos kits',
  },
];

/** 0-based: exibe no 6º, 12º, 18º... lote, nunca em intervalos menores. */
export function feedSponsorFor(index: number): SponsorCreative | null {
  if (!Number.isFinite(index) || index < 0) return null;
  if ((index + 1) % 6 !== 0) return null;
  const cycle = Math.floor((index + 1) / 6);
  if (cycle === 1) return FAZENDA_GUIMARAES;
  return HOUSE_SLOTS[(cycle - 2) % HOUSE_SLOTS.length] ?? FAZENDA_GUIMARAES;
}

export function sponsorForSlot(slot: SponsorSlot, index = 0): SponsorCreative | null {
  if (slot === 'feed_inline') return feedSponsorFor(index);
  if (slot === 'lot_detail_banner') return FAZENDA_GUIMARAES;
  if (slot === 'auction_header') return HOUSE_SLOTS[0];
  return null;
}

export function houseSlotForSegment(segment?: string | null): SponsorCreative | undefined {
  if (!segment) return undefined;
  return HOUSE_SLOTS.find((slot) => slot.category === segment);
}
