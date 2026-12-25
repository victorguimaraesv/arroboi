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
 * Publicidade nativa (simulada)
 *
 * Peças de vitrine do próprio Arroboi: mostram à comunidade como um anúncio de
 * patrocinador aparece dentro do feed e no topo do perfil. Marcas, textos e
 * fotos são fictícios e cada peça sai rotulada como "Publicidade" — o CTA leva
 * ao contato comercial do app, nunca a uma loja de terceiro.
 * ------------------------------------------------------------------------- */

export type SimulatedAdSegment = 'nutricao' | 'leilao' | 'insumos' | 'genetica' | 'casa';

export interface SimulatedAd {
  id: string;
  /** Marca fictícia exibida como patrocinadora. */
  brand: string;
  segment: SimulatedAdSegment;
  /** Chamada curta em destaque. */
  headline: string;
  description: string;
  cta: string;
  href: string;
  monogram: string;
  /** Foto do acervo do app (public/media). */
  image: string;
  countryCode: CountryCode | 'ALL';
}

export const SIMULATED_AD_SEGMENT_LABEL: Record<SimulatedAdSegment, string> = {
  nutricao: 'Nutrição animal',
  leilao: 'Leilão',
  insumos: 'Insumos',
  genetica: 'Genética',
  casa: 'Anuncie no Arroboi',
};

/** Estoque de peças simuladas: rodam em ciclo no feed e no perfil. */
export const SIMULATED_ADS: SimulatedAd[] = [
  {
    id: 'ad-nutribov',
    brand: 'NutriBov Nutrição Animal',
    segment: 'nutricao',
    headline: 'Sal proteinado e suplemento para o cocho que rende',
    description:
      'Linha completa para cria, recria e engorda, com fórmula ajustada ao pasto da sua região e entrega nos piquetes. Lotes de BR e PY.',
    cta: 'Falar com a NutriBov',
    href: '/comercial?intent=patrocinio',
    monogram: 'NB',
    image: '/media/confinamento-03.webp',
    countryCode: 'ALL',
  },
  {
    id: 'ad-pampa',
    brand: 'Leiloeira Pampa Agro',
    segment: 'leilao',
    headline: 'Leilão de touros e matrizes Nelore, ao vivo, dia 18',
    description:
      'Catálogo com 220 lotes avaliados, transmissão aberta e assessoria de lance por WhatsApp. Aceita animais de BR e do Paraguai.',
    cta: 'Ver catálogo do leilão',
    href: '/comercial?intent=patrocinio',
    monogram: 'PA',
    image: '/media/nelore-touro-02.webp',
    countryCode: 'ALL',
  },
  {
    id: 'ad-insumos',
    brand: 'Casa do Insumo Agro',
    segment: 'insumos',
    headline: 'Adubação de pastagem com análise de solo inclusa',
    description:
      'Kits de correção e adubação para reforma de pasto, com laudo técnico e frete combinado para a sua fazenda.',
    cta: 'Pedir orçamento',
    href: '/comercial?intent=patrocinio',
    monogram: 'CI',
    image: '/media/pasto-01.webp',
    countryCode: 'ALL',
  },
  {
    id: 'ad-genetica',
    brand: 'Genética Zebu Plus',
    segment: 'genetica',
    headline: 'Sêmen sexado e embriões com avaliação genômica',
    description:
      'Touros provados em DEP para precocidade e acabamento, com sêmen sexado de fêmea para multiplicar matrizes do seu rebanho.',
    cta: 'Conhecer as doses',
    href: '/comercial?intent=patrocinio',
    monogram: 'GZ',
    image: '/media/nelore-lote-01.webp',
    countryCode: 'ALL',
  },
  {
    id: 'ad-casa',
    brand: 'Arroboi',
    segment: 'casa',
    headline: 'Anuncie sua marca no Arroboi',
    description:
      'Espaço nativo no feed e no perfil para nutrição, leilão, insumos, genética e serviços. Atendimento direto com a equipe, sem plano.',
    cta: 'Quero anunciar',
    href: '/comercial?intent=patrocinio',
    monogram: 'AR',
    image: '/media/novilhas-angus-01.webp',
    countryCode: 'ALL',
  },
];

/** A cada 4 anúncios do feed entra uma peça patrocinada (nunca no primeiro). */
export const FEED_AD_EVERY = 4;

/** Peça patrocinada para a posição informada do feed (0-based) ou `null`. */
export function feedAdFor(index: number): SimulatedAd | null {
  if (!Number.isFinite(index) || index < 0) return null;
  if ((index + 1) % FEED_AD_EVERY !== 0) return null;
  const cycle = Math.floor((index + 1) / FEED_AD_EVERY);
  return SIMULATED_ADS[(cycle - 1) % SIMULATED_ADS.length] ?? SIMULATED_ADS[0];
}

/** Peças que rotacionam no banner de patrocínio do perfil / Mais. */
export const PROFILE_SPONSOR_ADS: SimulatedAd[] = [
  SIMULATED_ADS[0],
  SIMULATED_ADS[1],
  SIMULATED_ADS[2],
  SIMULATED_ADS[4],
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

