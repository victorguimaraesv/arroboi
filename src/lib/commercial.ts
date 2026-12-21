import { supabase } from './supabase';

export const COMMERCIAL_WHATSAPP = '5567998303131';
export const COMMERCIAL_EMAIL = 'arroboi.brasil@gmail.com';

export interface CommercialInquiry {
  company: string;
  name: string;
  segment: string;
  phone: string;
  plan: string;
  message: string;
}

export function commercialMessage(input: CommercialInquiry): string {
  return [
    'Olá! Tenho interesse no Arroboi.',
    `Empresa: ${input.company}`,
    `Contato: ${input.name}`,
    `Segmento: ${input.segment}`,
    `Telefone/WhatsApp: ${input.phone || 'não informado'}`,
    `Plano: ${input.plan}`,
    `Mensagem: ${input.message || 'sem observações'}`,
  ].join('\n');
}

export function commercialWhatsAppUrl(input: CommercialInquiry): string {
  return `https://wa.me/${COMMERCIAL_WHATSAPP}?text=${encodeURIComponent(commercialMessage(input))}`;
}

export function commercialMailtoUrl(input: CommercialInquiry): string {
  const subject = `Arroboi comercial — ${input.company} — ${input.plan}`;
  return `mailto:${COMMERCIAL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    commercialMessage(input),
  )}`;
}

/** Edge Function opcional; falha não impede mailto/WhatsApp. */
export async function sendCommercialInquiry(input: CommercialInquiry): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.functions.invoke('commercial-inquiry', {
      body: { ...input, to: COMMERCIAL_EMAIL },
    });
    return !error;
  } catch {
    return false;
  }
}
