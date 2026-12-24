/** Limpeza de texto PT/ES vindo de HTML de leiloeiras e portais. */
export function cleanText(input: string | undefined | null): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s*([,.;:!?])\s*/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove acentos para comparação (não altera o texto exibido). */
export function deburr(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Converte "1.234,56", "1,234.56", "1234" e "1 234" em número. */
export function parseNumber(input: string | number | undefined | null): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;

  const raw = input.replace(/[^\d.,-]/g, '').trim();
  if (!raw) return null;

  const hasComma = raw.includes(',');
  const hasDot = raw.includes('.');
  let normalized = raw;

  if (hasComma && hasDot) {
    normalized =
      raw.lastIndexOf(',') > raw.lastIndexOf('.')
        ? raw.replace(/\./g, '').replace(',', '.')
        : raw.replace(/,/g, '');
  } else if (hasComma) {
    const decimals = raw.split(',').pop() ?? '';
    normalized = decimals.length === 3 ? raw.replace(/,/g, '') : raw.replace(',', '.');
  } else if (hasDot) {
    const parts = raw.split('.');
    const decimals = parts.pop() ?? '';
    normalized = decimals.length === 3 ? parts.join('') + decimals : raw;
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function titleCaseCity(city: string): string {
  const small = new Set(['de', 'da', 'do', 'dos', 'das', 'del', 'la', 'y']);
  return city
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => (index > 0 && small.has(word) ? word : word[0].toUpperCase() + word.slice(1)))
    .join(' ');
}

/** Extrai UF (BR) ou departamento (PY) a partir de texto livre. */
export const BR_STATE_NAMES: Record<string, string> = {
  'mato grosso do sul': 'MS',
  'mato grosso': 'MT',
  goias: 'GO',
  parana: 'PR',
  'sao paulo': 'SP',
  'minas gerais': 'MG',
  rondonia: 'RO',
  tocantins: 'TO',
  para: 'PA',
  bahia: 'BA',
  'rio grande do sul': 'RS',
};

export const PY_DEPARTMENTS = [
  'Alto Paraguay',
  'Alto Paraná',
  'Amambay',
  'Asunción',
  'Boquerón',
  'Caaguazú',
  'Caazapá',
  'Canindeyú',
  'Central',
  'Concepción',
  'Cordillera',
  'Guairá',
  'Itapúa',
  'Misiones',
  'Ñeembucú',
  'Paraguarí',
  'Presidente Hayes',
  'San Pedro',
];

export function normalizeState(value: string | undefined, country: 'BR' | 'PY'): string {
  const raw = cleanText(value);
  if (!raw) return '';
  const key = deburr(raw);
  if (country === 'BR') {
    const upper = raw.toUpperCase();
    if (/^[A-Z]{2}$/.test(upper)) return upper;
    return BR_STATE_NAMES[key] ?? '';
  }
  return PY_DEPARTMENTS.find((department) => deburr(department) === key) ?? '';
}
