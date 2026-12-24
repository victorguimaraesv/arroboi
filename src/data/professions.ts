import type { ProfessionId, SellerSpecialty } from '../types';

/**
 * Catálogo de atuações da cadeia pecuária — fonte única da verdade dos rótulos.
 *
 * Para incluir uma categoria nova:
 *   1. acrescente o id em `ProfessionId` (src/types.ts);
 *   2. acrescente a linha em `PROFESSIONS` aqui.
 * Nenhum outro arquivo precisa mudar: o seletor, o badge e o perfil leem daqui.
 */

export type ProfessionGroup =
  | 'producao'
  | 'comercial'
  | 'leiloes'
  | 'transporte'
  | 'tecnica'
  | 'servicos';

export interface Profession {
  id: ProfessionId;
  /** Rótulo completo, usado no seletor. */
  label: string;
  /** Rótulo curto, usado no badge do cabeçalho do perfil. */
  short: string;
  group: ProfessionGroup;
  /**
   * Equivalente gravado em `profiles.specialty` (o banco só aceita os 6 valores
   * de `SellerSpecialty`). Ausente quando a atuação não tem equivalente.
   */
  specialty?: SellerSpecialty;
}

export const PROFESSION_GROUPS: { key: ProfessionGroup; label: string }[] = [
  { key: 'producao', label: 'Produção' },
  { key: 'comercial', label: 'Comercial' },
  { key: 'leiloes', label: 'Leilões' },
  { key: 'transporte', label: 'Transporte e logística' },
  { key: 'tecnica', label: 'Técnica e nutrição' },
  { key: 'servicos', label: 'Serviços' },
];

export const PROFESSIONS: Profession[] = [
  { id: 'produtor_rural', label: 'Produtor Rural', short: 'Produtor rural', group: 'producao', specialty: 'venda_gado' },
  { id: 'confinamento', label: 'Confinamento', short: 'Confinamento', group: 'producao', specialty: 'confinamento' },
  { id: 'capataz_gerente', label: 'Capataz / Gerente de Fazenda', short: 'Capataz', group: 'producao' },
  { id: 'peao_tratador', label: 'Peão / Tratador', short: 'Peão', group: 'producao' },
  { id: 'vendedor_assessor', label: 'Vendedor / Assessor Comercial', short: 'Assessor comercial', group: 'comercial' },
  { id: 'corretor_gado', label: 'Corretor de Gado', short: 'Corretor de gado', group: 'comercial', specialty: 'venda_gado' },
  { id: 'leiloeiro', label: 'Leiloeira / Leiloeiro', short: 'Leiloeiro', group: 'leiloes', specialty: 'leiloes' },
  { id: 'motorista_boiadeiro', label: 'Motorista de Boiadeiro', short: 'Motorista boiadeiro', group: 'transporte', specialty: 'frete' },
  { id: 'transportador', label: 'Dono de Caminhão / Transportador', short: 'Transportador', group: 'transporte', specialty: 'frete' },
  { id: 'veterinario', label: 'Médico Veterinário', short: 'Veterinário', group: 'tecnica' },
  { id: 'zootecnista', label: 'Zootecnista', short: 'Zootecnista', group: 'tecnica' },
  { id: 'agronomo', label: 'Agrônomo', short: 'Agrônomo', group: 'tecnica' },
  { id: 'nutricao_mineral', label: 'Nutrição Mineral', short: 'Nutrição mineral', group: 'tecnica' },
  { id: 'servicos_maquinas', label: 'Prestador de Serviços / Máquinas', short: 'Serviços e máquinas', group: 'servicos' },
];

/** Atuação padrão de uma conta nova (nada preenchido ainda). */
export const DEFAULT_PROFESSION_ID: ProfessionId = 'produtor_rural';

/** Máximo de atuações por perfil: 1 principal + 1 secundária. */
export const MAX_PROFESSIONS = 2;

/**
 * O perfil é de Produtor Rural (principal ou secundária)? É o gatilho do bloco
 * de identidade profissional (ciclos de produção, manejo e raças do rebanho).
 */
export function isRuralProducer(ids?: ProfessionId[] | null): boolean {
  return normalizeProfessions(ids).includes('produtor_rural');
}

export function professionById(id?: ProfessionId | null): Profession | undefined {
  if (!id) return undefined;
  return PROFESSIONS.find((profession) => profession.id === id);
}

export function professionLabel(id?: ProfessionId | null): string {
  return professionById(id)?.label ?? '';
}

export function professionShortLabel(id?: ProfessionId | null): string {
  return professionById(id)?.short ?? '';
}

/** Normaliza a lista salva: descarta ids desconhecidos, duplicados e o excedente. */
export function normalizeProfessions(ids?: ProfessionId[] | null): ProfessionId[] {
  const clean = (ids ?? []).filter(
    (id, index, list) => professionById(id) && list.indexOf(id) === index,
  );
  return clean.slice(0, MAX_PROFESSIONS);
}

/** Badges do cabeçalho: principal primeiro, sem repetir. */
export function professionBadges(ids?: ProfessionId[] | null): Profession[] {
  return normalizeProfessions(ids)
    .map((id) => professionById(id))
    .filter((profession): profession is Profession => Boolean(profession));
}

/** Valor equivalente de `profiles.specialty` para a atuação principal. */
export function professionSpecialty(ids?: ProfessionId[] | null): SellerSpecialty | undefined {
  const [primary] = normalizeProfessions(ids);
  return professionById(primary)?.specialty;
}
