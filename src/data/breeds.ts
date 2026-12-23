/**
 * Vocabulário canônico de raças usado no perfil ("Raças em destaque").
 * Mantém a mesma lista do normalizador da ingestão (`ingestion/src/normalizers/breeds.ts`)
 * para o perfil, os lotes e o feed falarem a mesma língua — sem raça inventada.
 */
export const BREEDS = [
  'Nelore',
  'Guzerá',
  'Tabapuã',
  'Gir',
  'Anelorado',
  'Brahman',
  'Brangus',
  'Braford',
  'Angus',
  'Hereford',
  'Canchim',
  'Senepol',
  'Cruzado',
] as const;

export type Breed = (typeof BREEDS)[number];

/** Máximo de raças em destaque no perfil. */
export const MAX_BREEDS = 5;

/** Mantém apenas raças do catálogo, sem duplicar, na ordem canônica. */
export function normalizeBreeds(values?: string[] | null): string[] {
  const wanted = new Set((values ?? []).map((value) => value.trim().toLowerCase()));
  return BREEDS.filter((breed) => wanted.has(breed.toLowerCase())).slice(0, MAX_BREEDS);
}
