import { CURRENCY_TO_BRL } from '../config';
import type { CurrencyCode, PriceUnit } from '../types';
import { deburr, parseNumber } from './text';

export function normalizeCurrency(value: string | undefined): CurrencyCode {
  const raw = deburr(value ?? '');
  if (/(us\$|usd|dolar|dolares|dólar)/.test(raw)) return 'USD';
  if (/(₲|gs\.?|guarani|guaranies|guaraníes|pyg)/.test(raw)) return 'PYG';
  if (/(r\$|brl|real|reais)/.test(raw)) return 'BRL';
  return 'BRL';
}

export function normalizePriceUnit(value: string | undefined): PriceUnit {
  const raw = deburr(value ?? '');
  if (/(@|arroba|arrobas)/.test(raw)) return 'arroba';
  return 'cabeca';
}

export function priceToBrl(price: number, currency: CurrencyCode): number {
  return Math.round(price * CURRENCY_TO_BRL[currency]);
}

/** Extrai preço + moeda de textos como "US$ 520/cab." ou "R$ 2.450,00". */
export function parsePrice(input: {
  price?: number | string;
  currency?: string;
  text?: string;
}): { price: number | null; currency: CurrencyCode } {
  const currency = normalizeCurrency(input.currency ?? input.text);
  const direct = parseNumber(input.price);
  if (direct && direct > 0) return { price: direct, currency };

  const text = input.text ?? '';
  const match = /(r\$|us\$|\$|₲|gs\.?)?\s*([\d.,]{3,})/i.exec(text);
  if (match) {
    const parsed = parseNumber(match[2]);
    if (parsed && parsed > 0) return { price: parsed, currency: normalizeCurrency(match[1] ?? currency) };
  }
  return { price: null, currency };
}

export function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}
