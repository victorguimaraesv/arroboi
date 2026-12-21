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

export interface BoostPlan {
  id: 'destaque_avulso' | 'assinatura_destaque';
  name: string;
  priceLabel: string;
  cadence: string;
  summary: string;
  cta: string;
  mode: 'local_boost' | 'interest';
}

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

export const BOOST_PLANS: BoostPlan[] = [
  {
    id: 'destaque_avulso',
    name: 'Destaque Avulso',
    priceLabel: 'R$ 29,90',
    cadence: 'por 7 dias',
    summary: 'Selo DESTAQUE e prioridade de subida no feed para um anúncio.',
    cta: 'Destacar por 7 dias',
    mode: 'local_boost',
  },
  {
    id: 'assinatura_destaque',
    name: 'Assinatura Destaque no Topo',
    priceLabel: 'Sob consulta',
    cadence: 'pré-venda',
    summary:
      'Para fazendas, leiloeiras e confinamentos com recorrência de lotes. Interesse registrado sem cobrança no app.',
    cta: 'Registrar interesse',
    mode: 'interest',
  },
];

export const COMMERCIAL_PLANS: CommercialPlan[] = [
  {
    id: 'feed_inline',
    name: 'Banner no feed',
    description: 'Criativo com foto real e legenda entre lotes, com limite de 1 a cada 6 anúncios.',
    priceLabel: 'Sob consulta',
  },
  {
    id: 'lot_detail_banner',
    name: 'Banner no detalhe do lote',
    description: 'Presença no momento de decisão de compra, abaixo da oferta.',
    priceLabel: 'Sob consulta',
  },
  {
    id: 'auction_header',
    name: 'Cabeçalho da agenda',
    description: 'Marca no topo da agenda de leilões ao vivo e próximos.',
    priceLabel: 'Sob consulta',
  },
  {
    id: 'commercial_card',
    name: 'Card comercial',
    description: 'Card de parceiro para leiloeira, confinamento, frete ou nutrição.',
    priceLabel: 'Sob consulta',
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
