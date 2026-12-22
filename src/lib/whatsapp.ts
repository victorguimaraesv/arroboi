import type { Lot } from '../types';
import { geneticTypeOf, REPRODUCTIVE_STATUS_LABEL, SEMEN_TYPE_LABEL } from '../data/categories';
import { formatMoney, priceUnitLabel } from './format';
import { trackLead } from './actions';
import {
  OFFICIAL_WHATSAPP,
  OFFICIAL_WHATSAPP_MASKED,
  formatWhatsApp,
  isValidWhatsApp,
  maskWhatsApp,
  normalizeWhatsApp,
  officialWhatsAppUrl,
} from './commercial';

export { formatWhatsApp, isValidWhatsApp, maskWhatsApp, normalizeWhatsApp };

/** Aceita apenas números normalizáveis para 55…/595…; nunca monta link quebrado. */
export function isUsableWhatsApp(phone?: string): boolean {
  return isValidWhatsApp(phone);
}

/** Link wa.me já normalizado ou null (para esconder o botão quando não há número). */
export function lotWhatsAppUrl(lot: Lot): string | null {
  const phone = normalizeWhatsApp(lot.whatsapp);
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(lotWhatsAppMessage(lot))}`;
}

export function lotWhatsAppMessage(lot: Lot): string {
  const genetic = geneticTypeOf(lot);
  const noun =
    genetic === 'touro'
      ? 'o touro'
      : genetic === 'matriz'
        ? 'a matriz'
        : genetic === 'semen'
          ? 'o sêmen'
          : 'o lote';
  const extra =
    genetic === 'matriz' && lot.reproductive_status
      ? ` (${REPRODUCTIVE_STATUS_LABEL[lot.reproductive_status]})`
      : genetic === 'semen' && lot.semen_type
        ? ` (${SEMEN_TYPE_LABEL[lot.semen_type]}${lot.semen_bull ? ` • ${lot.semen_bull}` : ''})`
        : '';
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://arroboi.pages.dev';
  const priceLine = lot.price_on_request
    ? 'Preço: a combinar com o vendedor'
    : `Preço no anúncio: ${formatMoney(lot.price, lot.currency)} / ${priceUnitLabel(lot.price_unit)}`;
  return [
    `Olá! Vi ${noun} "${lot.title}"${extra} em ${lot.city}/${lot.state} (${lot.country_code}).`,
    priceLine,
    'Tenho interesse e gostaria de mais informações.',
    `Link: ${origin}/lote/${lot.id}`,
  ].join(' ');
}

/** Dispara lead e abre o WhatsApp; tracking nunca bloqueia a abertura. */
export function openLotWhatsApp(lot: Lot): string | null {
  try {
    trackLead('whatsapp_click', { lotId: lot.id, countryCode: lot.country_code });
  } catch {
    /* tracking não bloqueia o contato */
  }
  const url = lotWhatsAppUrl(lot);
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
  return url;
}

/** Suporte oficial: sempre o número da equipe, com opção de override por env. */
export function supportWhatsAppUrl(
  message = 'Olá! Preciso de ajuda com o Arroboi (anúncio, leilão ou genética).',
): string {
  const override = (import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined)?.trim();
  const phone = normalizeWhatsApp(override) ?? OFFICIAL_WHATSAPP;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function lotWhatsAppLabel(lot: Lot): string {
  const pretty = formatWhatsApp(lot.whatsapp);
  return pretty ? `WhatsApp ${pretty}` : 'WhatsApp';
}

export function officialSupportLabel(): string {
  // Nunca imprime o número completo: só o canal oficial mascarado.
  return maskWhatsApp(OFFICIAL_WHATSAPP) ?? OFFICIAL_WHATSAPP_MASKED;
}

export { officialWhatsAppUrl };
