/**
 * Identidade profissional do Produtor Rural — catálogo fechado dos chips de
 * ciclos de produção, manejo e raças do rebanho.
 *
 * Fonte única da verdade (espelhada nos CHECKs da UI e no ranqueamento de
 * sugestões em `src/lib/suggestions.ts` e na RPC `suggest_profiles`):
 * persiste em `profiles.production_cycles / management_types / cattle_breeds`
 * (migration 20261226).
 *
 * Para incluir um valor novo: acrescente aqui e na RPC `suggest_profiles`
 * (pares de sinergia) — o resto do app lê deste catálogo.
 */

export const PRODUCTION_CYCLES = [
  'Cria',
  'Recria',
  'Recria e Engorda',
  'Engorda/Terminação',
  'Ciclo Completo (Cria, Recria e Engorda)',
] as const;

export const MANAGEMENT_TYPES = [
  'Pasto extensivo',
  'Rotacionado',
  'RIP',
  'TIP',
  'Confinamento',
  'Semiconfinamento',
  'ILP/ILPF',
  'Orgânico/Regenerativo',
] as const;

export const CATTLE_BREEDS = [
  'Nelore',
  'Tucura',
  'Brahman',
  'Angus',
  'Brangus',
  'Braford',
  'Senepol',
  'Tabapuã',
  'Guzerá',
  'Caracu',
  'Cruzamento Industrial',
  'Outro',
] as const;

/**
 * Normaliza uma lista salva: descarta valores fora do catálogo, duplica-e-some
 * e devolve na ordem canônica (mesma regra de `normalizeBreeds`).
 */
export function normalizeCatalog(
  values: readonly string[] | null | undefined,
  catalog: readonly string[],
): string[] {
  const wanted = new Set((values ?? []).map((value) => value.trim().toLowerCase()));
  return catalog.filter((item) => wanted.has(item.toLowerCase()));
}

export const normalizeProductionCycles = (values?: readonly string[] | null): string[] =>
  normalizeCatalog(values, PRODUCTION_CYCLES);

export const normalizeManagementTypes = (values?: readonly string[] | null): string[] =>
  normalizeCatalog(values, MANAGEMENT_TYPES);

export const normalizeCattleBreeds = (values?: readonly string[] | null): string[] =>
  normalizeCatalog(values, CATTLE_BREEDS);

/** Liga/desliga um chip mantendo a ordem canônica do catálogo. */
export function toggleCatalogValue(
  catalog: readonly string[],
  current: readonly string[],
  value: string,
): string[] {
  if (current.includes(value)) return current.filter((item) => item !== value);
  return normalizeCatalog([...current, value], catalog);
}

/** Texto curto para selos/listas (ex.: "Recria e Engorda" → "Recria+Engorda"). */
export const RURAL_TAG_SHORT: Record<string, string> = {
  'Recria e Engorda': 'Recria+Engorda',
  'Engorda/Terminação': 'Engorda',
  'Ciclo Completo (Cria, Recria e Engorda)': 'Ciclo completo',
  'Pasto extensivo': 'Pasto',
  Semiconfinamento: 'Semiconf.',
  'Orgânico/Regenerativo': 'Orgânico',
  'Cruzamento Industrial': 'Cruz. industrial',
};

export function shortRuralTag(tag: string): string {
  return RURAL_TAG_SHORT[tag] ?? tag;
}
