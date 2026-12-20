import { cleanText, deburr, parseNumber } from './text';

export const KG_PER_ARROBA_LIVE = 30; // peso vivo (o @ de carcaça é 15 kg)

export function arrobasToKg(arrobas: number): number {
  return Math.round(arrobas * KG_PER_ARROBA_LIVE);
}

export function kgToArrobas(kg: number): number {
  return Math.round((kg / KG_PER_ARROBA_LIVE) * 10) / 10;
}

/** Peso em kg a partir de "430 kg", "14 @", "14,5 arrobas" ou campos numéricos. */
export function normalizeWeight(input: {
  weightKg?: number | string;
  weightArrobas?: number | string;
  text?: string;
  fallbackCategory?: string;
}): { weightKg: number; source: string } {
  const kgValue = parseNumber(input.weightKg);
  if (kgValue && kgValue > 0) {
    // Alguns portais enviam arrobas no campo "peso".
    if (kgValue < 30) return { weightKg: arrobasToKg(kgValue), source: 'campo_arroba' };
    return { weightKg: Math.round(kgValue), source: 'campo_kg' };
  }

  const arrobaValue = parseNumber(input.weightArrobas);
  if (arrobaValue && arrobaValue > 0) {
    return { weightKg: arrobasToKg(arrobaValue), source: 'campo_arroba' };
  }

  const text = deburr(cleanText(input.text ?? ''));
  const kgMatch = /(\d{2,4}(?:[.,]\d+)?)\s*(kg|quilos|kilos)/.exec(text);
  if (kgMatch) {
    const value = parseNumber(kgMatch[1]);
    if (value) return { weightKg: Math.round(value), source: 'texto_kg' };
  }
  const arrobaMatch = /(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:@|arrobas?|arrobas)/.exec(text);
  if (arrobaMatch) {
    const value = parseNumber(arrobaMatch[1]);
    if (value) return { weightKg: arrobasToKg(value), source: 'texto_arroba' };
  }

  const fallback: Record<string, number> = {
    bezerro: 190,
    desmama: 195,
    boi_gordo: 540,
    novilho: 420,
    novilha: 340,
    vaca_invernada: 400,
    touro_po: 750,
    confinamento: 460,
    pequeno_lote: 220,
  };
  const weight = fallback[input.fallbackCategory ?? 'novilho'] ?? 400;
  return { weightKg: weight, source: 'estimado_categoria' };
}

export function normalizeQuantity(input: {
  quantity?: number | string;
  text?: string;
}): number | null {
  const direct = parseNumber(input.quantity);
  if (direct && direct > 0) return Math.round(direct);
  const text = deburr(cleanText(input.text ?? ''));
  const match = /(\d{1,5})\s*(cab|cabecas|cabezas|animais|animales|bezerros|novilhos|novillos)/.exec(
    text,
  );
  if (match) {
    const value = parseNumber(match[1]);
    if (value) return Math.round(value);
  }
  return null;
}

export function normalizeAgeMonths(input: {
  ageMonths?: number | string;
  ageLabel?: string;
  fallbackCategory?: string;
}): number {
  const direct = parseNumber(input.ageMonths);
  if (direct && direct > 0) return Math.round(direct);

  const text = deburr(cleanText(input.ageLabel ?? ''));
  const years = /(\d{1,2})\s*(ano|anos|años)/.exec(text);
  if (years) return Number(years[1]) * 12;
  const months = /(\d{1,2})\s*(mes|meses)/.exec(text);
  if (months) return Number(months[1]);

  const fallback: Record<string, number> = {
    bezerro: 8,
    desmama: 9,
    boi_gordo: 36,
    novilho: 24,
    novilha: 20,
    vaca_invernada: 48,
    touro_po: 30,
    confinamento: 26,
    pequeno_lote: 10,
  };
  return fallback[input.fallbackCategory ?? 'novilho'] ?? 24;
}
