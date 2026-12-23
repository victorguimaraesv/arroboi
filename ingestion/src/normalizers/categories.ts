import { deburr } from './text';

export type NormalizedCategory =
  | 'bezerro'
  | 'desmama'
  | 'boi_gordo'
  | 'novilho'
  | 'novilha'
  | 'vaca_invernada'
  | 'touro_po'
  | 'touro'
  | 'matriz'
  | 'semen'
  | 'leite'
  | 'confinamento'
  | 'pequeno_lote';

export const CATEGORY_LABELS: Record<NormalizedCategory, string> = {
  bezerro: 'Bezerros',
  desmama: 'Desmama',
  boi_gordo: 'Boi Gordo',
  novilho: 'Novilhos / Novillos',
  novilha: 'Novilhas',
  vaca_invernada: 'Vacas de Invernada',
  touro_po: 'Touros PO',
  touro: 'Touros',
  matriz: 'Matrizes',
  semen: 'Sêmen',
  leite: 'Leite',
  confinamento: 'Confinamento',
  pequeno_lote: 'Pequenos Lotes',
};

const RULES: { category: NormalizedCategory; patterns: RegExp }[] = [
  { category: 'desmama', patterns: /(desmama|destete|desmame)/ },
  { category: 'semen', patterns: /(semen|sêmen|doses|dosis|palheta|pajuela)/ },
  { category: 'leite', patterns: /(leite|leche|girolando|vaca de leite)/ },
  { category: 'touro_po', patterns: /(touro|toro|reproductor|reprodutor|\bpo\b|puro de origem)/ },
  { category: 'matriz', patterns: /(matriz|matrices|prenhe|preñada|parida|vaca de cria)/ },
  { category: 'touro', patterns: /(touro|toro|reproductor|reprodutor)/ },
  // Fases de produção: "engorda/terminação" é boi gordo; "recria" entra como
  // novilho (fêmea de recria deve vir declarada como novilha/matriz).
  { category: 'boi_gordo', patterns: /(boi gordo|novillo gordo|pronto (para )?abate|terminad|engorda)/ },
  { category: 'confinamento', patterns: /(confinamento|confinamiento|feedlot|terminacao|terminacion)/ },
  { category: 'vaca_invernada', patterns: /(vaca|matriz|vacas)/ },
  { category: 'novilha', patterns: /(novilha|vaquilla|ternera)/ },
  { category: 'novilho', patterns: /(novilho|novillo|garrote|novillito|recria|recría)/ },
  { category: 'bezerro', patterns: /(bezerro|ternero|bezerra|ternera|guacho|\bcria\b)/ },
  { category: 'pequeno_lote', patterns: /(pequeno lote|pocas cabezas|pequeño lote)/ },
];

/**
 * Categoria a partir de texto PT/ES. Prefere a categoria declarada,
 * cai para o título e por fim usa a faixa de peso/quantidade.
 */
export function normalizeCategory(input: {
  declared?: string;
  title?: string;
  description?: string;
  quantity?: number;
  weightKg?: number;
}): { category: NormalizedCategory; label: string } {
  const declared = deburr(input.declared ?? '');
  const haystack = deburr(`${input.declared ?? ''} ${input.title ?? ''} ${input.description ?? ''}`);

  if (declared) {
    for (const rule of RULES) {
      if (rule.patterns.test(declared)) {
        return { category: rule.category, label: CATEGORY_LABELS[rule.category] };
      }
    }
  }

  for (const rule of RULES) {
    if (rule.patterns.test(haystack)) {
      return { category: rule.category, label: CATEGORY_LABELS[rule.category] };
    }
  }

  const weight = input.weightKg ?? 0;
  const quantity = input.quantity ?? 0;
  if (weight > 0 && weight < 260) return { category: 'bezerro', label: CATEGORY_LABELS.bezerro };
  if (weight >= 480) return { category: 'boi_gordo', label: CATEGORY_LABELS.boi_gordo };
  if (quantity > 0 && quantity <= 30) {
    return { category: 'pequeno_lote', label: CATEGORY_LABELS.pequeno_lote };
  }
  return { category: 'novilho', label: CATEGORY_LABELS.novilho };
}
