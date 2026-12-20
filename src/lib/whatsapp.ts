import type { Lot } from '../types';
import { geneticTypeOf, REPRODUCTIVE_STATUS_LABEL, SEMEN_TYPE_LABEL } from '../data/categories';
import { formatMoney, priceUnitLabel } from './format';
import { trackLead } from './actions';

const cleanPhone = (value?: string) => (value ?? '').replace(/\D/g, '');

export function isUsableWhatsApp(phone?: string): boolean {
  const digits = cleanPhone(phone);
  return digits.length >= 10 && digits.length <= 15;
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
  return [
    `Olá! Vi ${noun} "${lot.title}"${extra} em ${lot.city}/${lot.state} (${lot.country_code}).`,
    `Preço no anúncio: ${formatMoney(lot.price, lot.currency)} / ${priceUnitLabel(lot.price_unit)}`,
    `Tenho interesse e gostaria de mais informações.`,
    `Link: ${origin}/lote/${lot.id}`,
  ].join(' ');
}

export function lotWhatsAppUrl(lot: Lot): string | null {
  if (!isUsableWhatsApp(lot.whatsapp)) return null;
  return `https://wa.me/${cleanPhone(lot.whatsapp)}?text=${encodeURIComponent(
    lotWhatsAppMessage(lot),
  )}`;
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

export function supportWhatsAppUrl(): string | null {
  const phone = (import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined)?.trim();
  if (!phone || !isUsableWhatsApp(phone)) return null;
  const message = encodeURIComponent(
    'Olá! Preciso de ajuda com o Arroboi (anúncio, leilão ou genética).',
  );
  return `https://wa.me/${cleanPhone(phone)}?text=${message}`;
}
