/**
 * Contato oficial do Arroboi — destaque de anúncio, patrocínio e suporte.
 * A fase é 100% gratuita: nenhuma cobrança, tabela comercial ou autoatendimento.
 * Tudo é resolvido por WhatsApp/e-mail direto com a equipe.
 */
export const OFFICIAL_WHATSAPP = '5567998303131';
export const OFFICIAL_WHATSAPP_LABEL = '(67) 99830-3131';
/**
 * Rótulo de exibição do canal oficial: a UI nunca imprime o número completo.
 * O link/cópia continuam funcionando por baixo (helper `maskWhatsApp`).
 */
export const OFFICIAL_WHATSAPP_MASKED = '•••• 3131';
export const OFFICIAL_EMAIL = 'arroboi.brasil@gmail.com';
export const OFFICIAL_EMAIL_SUBJECT = 'Destaque / Patrocínio - Arroboi';

export type ContactIntent = 'destaque' | 'patrocinio' | 'suporte';

export interface PhoneParts {
  country: 'BR' | 'PY' | 'OTHER';
  national: string;
  e164: string;
  pretty: string;
}

const KEEP = (value?: string | null) => (value ?? '').replace(/\D/g, '');

/**
 * Normaliza para o formato wa.me: 55 + DDD + número (BR) ou 595 + número (PY).
 * Aceita máscara, espaços, parênteses, "+55" e números sem DDI.
 * Retorna null quando não dá para confirmar um número plausível.
 */
export function normalizeWhatsApp(input?: string | null): string | null {
  let digits = KEEP(input);
  if (!digits) return null;
  if (digits.startsWith('00')) digits = digits.slice(2);

  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }
  if (digits.startsWith('595') && (digits.length === 11 || digits.length === 12)) {
    return digits;
  }
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  if (digits.length === 9 && digits.startsWith('9')) {
    return `595${digits}`;
  }
  return null;
}

export function isValidWhatsApp(input?: string | null): boolean {
  return normalizeWhatsApp(input) !== null;
}

export function phoneParts(input?: string | null): PhoneParts | null {
  const e164 = normalizeWhatsApp(input);
  if (!e164) return null;
  if (e164.startsWith('55')) {
    const national = e164.slice(2);
    const ddd = national.slice(0, 2);
    const rest = national.slice(2);
    const pretty = `(${ddd}) ${rest.slice(0, rest.length - 4)}-${rest.slice(-4)}`;
    return { country: 'BR', national, e164, pretty };
  }
  if (e164.startsWith('595')) {
    const national = e164.slice(3);
    const pretty = `${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`.trim();
    return { country: 'PY', national, e164, pretty };
  }
  return { country: 'OTHER', national: e164, e164, pretty: e164 };
}

/** Exibição amigável: (67) 99830-3131. */
export function formatWhatsApp(input?: string | null): string {
  const parts = phoneParts(input);
  if (!parts) return '';
  return parts.country === 'BR' ? parts.pretty : `+${parts.e164}`;
}

/**
 * Versão mascarada para telas de conta: `•••• 3131`.
 * A UI do perfil nunca imprime o número completo — só o estado e os 4 últimos
 * dígitos (o link `wa.me` continua funcionando por baixo).
 */
export function maskWhatsApp(input?: string | null): string | null {
  const digits = normalizeWhatsApp(input) ?? KEEP(input);
  if (!digits) return null;
  return `•••• ${digits.slice(-4)}`;
}

export function officialWhatsAppUrl(
  message = 'Olá! Vim pelo Arroboi e quero falar com a equipe.',
): string {
  return `https://wa.me/${OFFICIAL_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

export function officialMailtoUrl(
  subject = OFFICIAL_EMAIL_SUBJECT,
  body = 'Olá! Vim pelo Arroboi e quero falar sobre destaque de anúncio ou patrocínio.',
): string {
  return `mailto:${OFFICIAL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export interface HighlightRequest {
  intent: ContactIntent;
  lot?: { id: string; title: string; city?: string; state?: string };
  name?: string;
  segment?: string;
  note?: string;
}

function highlightLines(input: HighlightRequest): string[] {
  const intro =
    input.intent === 'patrocinio'
      ? 'Olá! Quero ser patrocinador do Arroboi.'
      : input.intent === 'suporte'
        ? 'Olá! Preciso de ajuda no Arroboi.'
        : 'Olá! Quero destacar um anúncio no Arroboi.';
  const lines = [intro];
  if (input.lot) lines.push(`Anúncio: ${input.lot.title} (ID ${input.lot.id})`);
  if (input.lot?.city) {
    lines.push(`Praça: ${input.lot.city}/${input.lot.state ?? ''}`.replace(/\/$/, ''));
  }
  if (input.name) lines.push(`Nome/Fazenda: ${input.name}`);
  if (input.segment) lines.push(`Segmento: ${input.segment}`);
  if (input.note) lines.push(`Observação: ${input.note}`);
  lines.push('(Mensagem enviada pelo app Arroboi)');
  return lines;
}

export function highlightWhatsAppUrl(input: HighlightRequest): string {
  return officialWhatsAppUrl(highlightLines(input).join('\n'));
}

export function highlightMailtoUrl(input: HighlightRequest): string {
  const subject =
    input.intent === 'patrocinio'
      ? `Patrocínio - Arroboi${input.segment ? ` - ${input.segment}` : ''}`
      : input.intent === 'suporte'
        ? 'Suporte - Arroboi'
        : `Destaque - Arroboi${input.lot ? ` - ${input.lot.title}` : ''}`;
  return officialMailtoUrl(subject, highlightLines(input).join('\n'));
}

export function sponsorWhatsAppUrl(segment?: string, note?: string): string {
  return highlightWhatsAppUrl({ intent: 'patrocinio', segment, note });
}

export interface QuoteRequest {
  lot?: { id: string; title: string; city?: string; state?: string; priceLabel?: string };
  name?: string;
  note?: string;
}

/**
 * Cotação no WhatsApp oficial. Retorna a URL pronta de forma **síncrona**: o
 * `<a href>` abre direto no clique, sem modal, await ou estado intermediário.
 */
export function quoteWhatsAppUrl(input: QuoteRequest = {}): string {
  const lines = ['Olá! Quero uma cotação com a equipe do Arroboi.'];
  if (input.lot) lines.push(`Anúncio: ${input.lot.title} (ID ${input.lot.id})`);
  if (input.lot?.city) {
    lines.push(`Praça: ${input.lot.city}/${input.lot.state ?? ''}`.replace(/\/$/, ''));
  }
  if (input.lot?.priceLabel) lines.push(`Preço no anúncio: ${input.lot.priceLabel}`);
  if (input.name) lines.push(`Nome/Fazenda: ${input.name}`);
  if (input.note) lines.push(`Observação: ${input.note}`);
  lines.push('(Mensagem enviada pelo app Arroboi)');
  return officialWhatsAppUrl(lines.join('\n'));
}
