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

/** Selo do banner master: deixa explícito que é vitrine/exemplo, não case real. */
export const MASTER_BADGE = 'Patrocinador Master · Exemplo';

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

/**
 * Exemplos rotativos do banner de Patrocinador Master. Tudo é simulação de
 * vitrine (selo "EXEMPLO"); nada é vendido dentro do app — o CTA leva ao contato
 * oficial em `/comercial?intent=patrocinio`.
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

