import type { CountryCode } from '../types';
import { highlightWhatsAppUrl } from '../lib/commercial';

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
  /** Link externo (WhatsApp/e-mail) ou rota interna de contato. */
  href: string;
  category: SponsorCategory;
  countryCode: CountryCode | 'ALL';
  monogram: string;
  note?: string;
}

const wa = (segment: string) =>
  highlightWhatsAppUrl({
    intent: 'patrocinio',
    segment,
    note: 'Quero aparecer no feed do Arroboi.',
  });

/**
 * Espaços de casa: são chamadas para patrocínio, sem preço nem tabela comercial.
 * O contato vai direto para o WhatsApp oficial com o segmento pré-preenchido.
 */
export const HOUSE_SLOTS: SponsorCreative[] = [
  {
    id: 'sponsor-house-leiloeira',
    advertiser: 'Sua leiloeira',
    title: 'Sua leiloeira aqui',
    description: 'Agenda, transmissão e lotes com a mesma clareza do feed do Arroboi.',
    cta: 'Quero patrocinar',
    href: wa('leiloeira'),
    category: 'leiloeira',
    countryCode: 'ALL',
    monogram: 'SL',
  },
  {
    id: 'sponsor-house-confinamento',
    advertiser: 'Seu confinamento',
    title: 'Seu confinamento aqui',
    description: 'Mostre capacidade, dieta e lotes terminados para compradores de BR e PY.',
    cta: 'Quero patrocinar',
    href: wa('confinamento'),
    category: 'confinamento',
    countryCode: 'ALL',
    monogram: 'SC',
  },
  {
    id: 'sponsor-house-frete',
    advertiser: 'Seu frete boiadeiro',
    title: 'Seu frete aqui',
    description: 'Alcance quem está fechando lote e precisa de logística com documentação.',
    cta: 'Quero patrocinar',
    href: wa('frete'),
    category: 'frete',
    countryCode: 'ALL',
    monogram: 'SF',
  },
  {
    id: 'sponsor-house-nutricao',
    advertiser: 'Sua nutrição mineral',
    title: 'Sua nutrição aqui',
    description: 'Apresente suplementos, dietas e resultados para cria, recria e engorda.',
    cta: 'Quero patrocinar',
    href: wa('nutricao mineral'),
    category: 'nutricao_mineral',
    countryCode: 'ALL',
    monogram: 'SN',
  },
];

/** 0-based: exibe no 6º, 12º, 18º... lote, nunca em intervalos menores. */
export function feedSponsorFor(index: number): SponsorCreative | null {
  if (!Number.isFinite(index) || index < 0) return null;
  if ((index + 1) % 6 !== 0) return null;
  const cycle = Math.floor((index + 1) / 6);
  return HOUSE_SLOTS[(cycle - 1) % HOUSE_SLOTS.length] ?? HOUSE_SLOTS[0];
}

export function sponsorForSlot(slot: SponsorSlot, index = 0): SponsorCreative | null {
  if (slot === 'feed_inline') return feedSponsorFor(index);
  if (slot === 'lot_detail_banner') return HOUSE_SLOTS[0];
  if (slot === 'auction_header') return HOUSE_SLOTS[0];
  return null;
}

export function houseSlotForSegment(segment?: string | null): SponsorCreative | undefined {
  if (!segment) return undefined;
  return HOUSE_SLOTS.find(
    (slot) => slot.category === segment || slot.advertiser.toLowerCase().includes(segment.toLowerCase()),
  );
}

/** Selo do banner master: identifica a vitrine comercial sem rótulo extra. */
export const MASTER_BADGE = 'Patrocinador Master';

export interface MasterCreative {
  id: string;
  /** Prefixo do case: Fazenda / Transporte / Leilão. */
  prefix: string;
  /** Rótulo curto do seletor. */
  chip: string;
  category: SponsorCategory;
  tagline: string;
  description: string;
  highlights: string[];
  monogram: string;
  /** Espaço em aberto (não é um case): mostra "Sua marca aqui". */
  vacancy?: boolean;
}

/* ------------------------------------------------------------------------- *
 * Espaços de publicidade (placeholder neutro)
 *
 * Sem marca fictícia: cada peça é um espaço vago identificado apenas pela
 * categoria real do app — Leiloeiras, Fazendas, Compra de gado, Venda de gado,
 * Transporte — e pelo rótulo "Anuncie aqui". O CTA sempre leva ao contato
 * comercial do Arroboi; a foto é do acervo local, não é logo de ninguém.
 * ------------------------------------------------------------------------- */

export type AdSlotCategory =
  | 'anuncie_aqui'
  | 'leiloeiras'
  | 'fazendas'
  | 'compra_gado'
  | 'venda_gado'
  | 'transporte';

export interface AdSlot {
  id: string;
  category: AdSlotCategory;
  /** Texto de apoio do espaço, sem nome de marca. */
  description: string;
  cta: string;
  href: string;
  /** Foto do acervo do app (public/media). */
  image: string;
  countryCode: CountryCode | 'ALL';
}

export const AD_SLOT_CATEGORY_LABEL: Record<AdSlotCategory, string> = {
  anuncie_aqui: 'Anuncie aqui',
  leiloeiras: 'Leiloeiras',
  fazendas: 'Fazendas',
  compra_gado: 'Compra de gado',
  venda_gado: 'Venda de gado',
  transporte: 'Transporte',
};

/** Título único de todo espaço vago — nada de nome de patrocinador inventado. */
export const AD_SLOT_HEADLINE = 'Anuncie aqui';
/** Kicker que identifica o card como espaço comercial disponível. */
export const AD_SLOT_KICKER = 'Espaço para anúncio';

const COMMERCIAL_HREF = '/comercial?intent=patrocinio';

/** Estoque de espaços: rodam em ciclo no feed e no perfil. */
export const AD_SLOTS: AdSlot[] = [
  {
    id: 'slot-anuncie-aqui',
    category: 'anuncie_aqui',
    description:
      'Espaço reservado para a sua marca no feed e no perfil, com imagem, texto e link próprios para BR e PY.',
    cta: AD_SLOT_HEADLINE,
    href: COMMERCIAL_HREF,
    image: '/media/novilhas-angus-01.webp',
    countryCode: 'ALL',
  },
  {
    id: 'slot-leiloeiras',
    category: 'leiloeiras',
    description:
      'Espaço para leiloeiras divulgarem agenda, transmissão e catálogo de lotes para quem está comprando gado.',
    cta: AD_SLOT_HEADLINE,
    href: COMMERCIAL_HREF,
    image: '/media/nelore-touro-02.webp',
    countryCode: 'ALL',
  },
  {
    id: 'slot-fazendas',
    category: 'fazendas',
    description:
      'Espaço para fazendas e criatórios apresentarem genética, matrizes e lotes de cria e recria.',
    cta: AD_SLOT_HEADLINE,
    href: COMMERCIAL_HREF,
    image: '/media/nelore-pasto-01.webp',
    countryCode: 'ALL',
  },
  {
    id: 'slot-compra-gado',
    category: 'compra_gado',
    description:
      'Espaço para quem compra gado: bezerros, garrotes, novilhas e bois terminados, com praça e quantidade.',
    cta: AD_SLOT_HEADLINE,
    href: COMMERCIAL_HREF,
    image: '/media/bezerros-01.webp',
    countryCode: 'ALL',
  },
  {
    id: 'slot-venda-gado',
    category: 'venda_gado',
    description:
      'Espaço para quem vende gado: lotes fechados, leilão e venda direta, com foto e contato do anunciante.',
    cta: AD_SLOT_HEADLINE,
    href: COMMERCIAL_HREF,
    image: '/media/nelore-lote-01.webp',
    countryCode: 'ALL',
  },
  {
    id: 'slot-transporte',
    category: 'transporte',
    description:
      'Espaço para transporte e frete boiadeiro: frota, rotas e apoio com GTA no Brasil e guia SENACSA no Paraguai.',
    cta: AD_SLOT_HEADLINE,
    href: COMMERCIAL_HREF,
    image: '/media/pasto-01.webp',
    countryCode: 'ALL',
  },
];

/** A cada 4 anúncios do feed entra um espaço de publicidade (nunca no primeiro). */
export const FEED_AD_EVERY = 4;

/** Espaço de publicidade para a posição informada do feed (0-based) ou `null`. */
export function feedAdFor(index: number): AdSlot | null {
  if (!Number.isFinite(index) || index < 0) return null;
  if ((index + 1) % FEED_AD_EVERY !== 0) return null;
  const cycle = Math.floor((index + 1) / FEED_AD_EVERY);
  return AD_SLOTS[(cycle - 1) % AD_SLOTS.length] ?? AD_SLOTS[0];
}

/** Espaços que rotacionam no banner do perfil / Mais. */
export const PROFILE_AD_SLOTS: AdSlot[] = [
  AD_SLOTS[0],
  AD_SLOTS[1],
  AD_SLOTS[3],
  AD_SLOTS[5],
];

/**
 * Criativos rotativos do banner de Patrocinador Master. São peças de vitrine do
 * próprio Arroboi; nada é vendido dentro do app — o CTA leva ao contato oficial
 * em `/comercial?intent=patrocinio`.
 */
export const MASTER_CREATIVES: MasterCreative[] = [
  {
    id: 'master-fazenda',
    prefix: 'Fazenda',
    chip: 'Fazenda',
    category: 'fazenda',
    tagline: 'Genética, matrizes e lotes de cria com destaque nacional (BR + PY).',
    description: 'Vitrine fixa no topo do feed, com link direto para o contato do anunciante.',
    highlights: ['BR + PY', 'Touros e matrizes', 'Contato direto'],
    monogram: 'FA',
  },
  {
    id: 'master-transporte',
    prefix: 'Transporte',
    chip: 'Transporte',
    category: 'frete',
    tagline: 'Frota dedicada, frete a combinar e apoio documental (GTA / SENACSA).',
    description: 'Aparece para quem está fechando lote e precisa de logística com documentação.',
    highlights: ['Frota dedicada', 'Frete a combinar', 'GTA / SENACSA'],
    monogram: 'TA',
  },
  {
    id: 'master-leilao',
    prefix: 'Leilão',
    chip: 'Leilão',
    category: 'leiloeira',
    tagline: 'Agenda ao vivo, transmissão e liquidez direta no feed.',
    description: 'A leiloeira entra na agenda e no bloco de leilões com a transmissão oficial.',
    highlights: ['Agenda ao vivo', 'Transmissão', 'Liquidez no feed'],
    monogram: 'LA',
  },
  {
    id: 'master-vaga',
    prefix: 'Sua marca',
    chip: 'Vaga disponível',
    category: 'confinamento',
    tagline: 'Espaço master aberto para a próxima marca parceira do Arroboi.',
    description: 'Banner fixo acima do grid de categorias, com criativo e link próprios.',
    highlights: ['Topo do feed', 'Criativo próprio', 'Contato direto'],
    monogram: 'VA',
    vacancy: true,
  },
];

