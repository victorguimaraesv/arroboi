import { deburr } from './text';

const BREED_RULES: { canonical: string; patterns: string[] }[] = [
  { canonical: 'Nelore', patterns: ['nelore', 'nellore', 'nelorado', 'nelore mocho'] },
  { canonical: 'Brangus', patterns: ['brangus'] },
  { canonical: 'Braford', patterns: ['braford'] },
  { canonical: 'Brahman', patterns: ['brahman', 'brahmano', 'brahma'] },
  { canonical: 'Angus', patterns: ['angus', 'aberdeen'] },
  { canonical: 'Hereford', patterns: ['hereford'] },
  { canonical: 'Canchim', patterns: ['canchim'] },
  { canonical: 'Senepol', patterns: ['senepol'] },
  { canonical: 'Guzerá', patterns: ['guzera', 'guzerá'] },
  { canonical: 'Tabapuã', patterns: ['tabapua', 'tabapuã'] },
  { canonical: 'Gir', patterns: ['gir', 'gyr'] },
  { canonical: 'Anelorado', patterns: ['anelorado', 'anelorada'] },
  { canonical: 'Cruzado', patterns: ['cruzado', 'cruzada', 'mestizo', 'mestica', 'cruce'] },
];

/** Normaliza raças PT/ES para o vocabulário do app. */
export function normalizeBreed(value: string | undefined): string {
  const raw = deburr(value ?? '');
  if (!raw) return 'Nelore';
  for (const rule of BREED_RULES) {
    if (rule.patterns.some((pattern) => raw.includes(pattern))) return rule.canonical;
  }
  return 'Cruzado';
}

export function normalizeSex(value: string | undefined): 'macho' | 'femea' | 'misto' {
  const raw = deburr(value ?? '');
  if (!raw) return 'misto';
  if (/(femea|femeas|vaquilla|novilla|vaca|hembra|matriz)/.test(raw)) return 'femea';
  if (/(macho|machos|novillo|toro|garrote|bezerro|ternero)/.test(raw)) return 'macho';
  return 'misto';
}
