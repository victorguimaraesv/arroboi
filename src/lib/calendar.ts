/**
 * Gerador de lembrete em `.ics` (RFC 5545) — fallback quando o navegador não
 * libera notificações. Sem dependências e sem rede: o arquivo é montado no
 * próprio aparelho e aberto no calendário do sistema.
 */

export interface IcsEventInput {
  /** Identificador estável (ex.: `post-123`). */
  uid: string;
  title: string;
  description?: string;
  location?: string;
  start: Date;
  durationMinutes?: number;
  /** Antecedência do alarme, em minutos (0 desliga). */
  alarmMinutes?: number;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** `20261222T133000Z` — o formato aceito em DTSTART/DTEND. */
export function formatIcsDate(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/** Escapa vírgula, ponto e vírgula, barra invertida e quebra de linha. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildIcsEvent(input: IcsEventInput): string {
  const duration = input.durationMinutes ?? 60;
  const end = new Date(input.start.getTime() + duration * 60_000);
  const alarm = input.alarmMinutes ?? 30;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Arroboi//Lembretes//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.uid}@arroboi.pages.dev`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(input.start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
  ];
  if (input.description) lines.push(`DESCRIPTION:${escapeIcsText(input.description)}`);
  if (input.location) lines.push(`LOCATION:${escapeIcsText(input.location)}`);
  if (alarm > 0) {
    lines.push(
      'BEGIN:VALARM',
      `TRIGGER:-PT${alarm}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(input.title)}`,
      'END:VALARM',
    );
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

/** Baixa o `.ics` (navegador). Retorna `false` quando o download é bloqueado. */
export function downloadIcsFile(filename: string, content: string): boolean {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
  try {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
