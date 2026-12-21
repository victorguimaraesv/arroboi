import type {
  GeneticType,
  Lot,
  LotCategory,
  ReproductiveStatus,
  SemenType,
} from '../types';

export interface CategoryOption {
  key: LotCategory;
  label: string;
  group: 'corte' | 'genetica' | 'leite';
  genetic?: GeneticType;
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  { key: 'bezerro', label: 'Bezerros', group: 'corte' },
  { key: 'desmama', label: 'Desmama', group: 'corte' },
  { key: 'boi_gordo', label: 'Boi Gordo', group: 'corte' },
  { key: 'novilho', label: 'Novilhos / Novillos', group: 'corte' },
  { key: 'novilha', label: 'Novilhas', group: 'corte' },
  { key: 'vaca_invernada', label: 'Vacas de Invernada', group: 'corte' },
  { key: 'confinamento', label: 'Confinamento', group: 'corte' },
  { key: 'pequeno_lote', label: 'Pequenos Lotes', group: 'corte' },
  { key: 'touro_po', label: 'Touros PO', group: 'genetica', genetic: 'touro' },
  { key: 'touro', label: 'Touros', group: 'genetica', genetic: 'touro' },
  { key: 'matriz', label: 'Matrizes', group: 'genetica', genetic: 'matriz' },
  { key: 'semen', label: 'Sêmen', group: 'genetica', genetic: 'semen' },
  { key: 'leite', label: 'Leite', group: 'leite' },
];

export const CATEGORY_LABEL: Record<LotCategory, string> = CATEGORY_OPTIONS.reduce(
  (acc, option) => {
    acc[option.key] = option.label;
    return acc;
  },
  {} as Record<LotCategory, string>,
);

export const GENETIC_CATEGORIES = new Set<LotCategory>(['touro_po', 'touro', 'matriz', 'semen']);

export const REPRODUCTIVE_STATUS_LABEL: Record<ReproductiveStatus, string> = {
  vazia: 'Vazia',
  prenhe: 'Prenhe',
  parida: 'Parida',
};

export const SEMEN_TYPE_LABEL: Record<SemenType, string> = {
  convencional: 'Convencional',
  sexado: 'Sexado',
};

export function isGeneticLot(lot: Lot): boolean {
  return Boolean(lot.genetic_type) || GENETIC_CATEGORIES.has(lot.category);
}

export function geneticTypeOf(lot: Lot): GeneticType | null {
  if (lot.genetic_type) return lot.genetic_type;
  if (lot.category === 'touro' || lot.category === 'touro_po') return 'touro';
  if (lot.category === 'matriz') return 'matriz';
  if (lot.category === 'semen') return 'semen';
  return null;
}

export function categoryMatches(lot: Lot, category: LotCategory | 'all'): boolean {
  if (category === 'all') return true;
  if (category === 'touro_po') {
    return lot.category === 'touro_po' || lot.category === 'touro';
  }
  return lot.category === category;
}

export function geneticBadge(lot: Lot): string | null {
  const type = geneticTypeOf(lot);
  if (!type) return null;
  if (type === 'touro') return 'Genética • Touro';
  if (type === 'matriz') {
    return `Genética • Matriz${lot.reproductive_status ? ` ${REPRODUCTIVE_STATUS_LABEL[lot.reproductive_status]}` : ''}`;
  }
  return `Genética • Sêmen${lot.semen_type ? ` ${SEMEN_TYPE_LABEL[lot.semen_type]}` : ''}`;
}
