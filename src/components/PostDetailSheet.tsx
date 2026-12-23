import { useState } from 'react';
import type { SellerPost } from '../types';
import { Sheet } from './Sheet';
import { Avatar } from './PriceSparkline';
import { MediaImage } from './MediaImage';
import { trackLead } from '../lib/actions';
import { formatDateTime } from '../lib/format';
import { normalizeWhatsApp } from '../lib/whatsapp';
import { createReminder, notificationState } from '../lib/reminders';
import { buildIcsEvent, downloadIcsFile } from '../lib/calendar';
import { BellIcon, ChevronRightIcon, WhatsAppIcon } from './Icons';

const PERMISSION_LABEL: Record<ReturnType<typeof notificationState>, string> = {
  granted: 'notificações liberadas',
  denied: 'notificações bloqueadas — usamos o calendário',
  default: 'o navegador vai pedir permissão',
  unsupported: 'este navegador não tem notificações — usamos o calendário',
};

const oneHourFromNow = () => new Date(Date.now() + 60 * 60 * 1000);
const tomorrowMorning = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(8, 0, 0, 0);
  return date;
};

/**
 * Detalhe do comunicado aberto a partir do feed: conteúdo completo, contato do
 * autor e lembrete (notificação local ou `.ics` quando o navegador bloqueia).
 */
export function PostDetailSheet({
  post,
  onClose,
  onToast,
}: {
  post: SellerPost | null;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const [busy, setBusy] = useState<'1h' | 'amanha' | null>(null);
  const phone = normalizeWhatsApp(post?.author_whatsapp);
  const permission = notificationState();

  const schedule = async (mode: '1h' | 'amanha') => {
    if (!post) return;
    setBusy(mode);
    const when = mode === '1h' ? oneHourFromNow() : tomorrowMorning();
    const result = await createReminder(post, when);
    setBusy(null);
    onToast(result.message);
  };

  const manualIcs = () => {
    if (!post) return;
    const ok = downloadIcsFile(
      `arroboi-lembrete-${post.id}.ics`,
      buildIcsEvent({
        uid: `post-${post.id}-${Date.now()}`,
        title: `Arroboi • ${post.title}`,
        description: `${post.body}\n\n${post.author_name} • ${post.city}/${post.state}`,
        location: `${post.city}, ${post.state}`,
        start: oneHourFromNow(),
        durationMinutes: 30,
        alarmMinutes: 15,
      }),
    );
    onToast(
      ok
        ? 'Arquivo .ics gerado. Abra no calendário do aparelho.'
        : 'O navegador bloqueou o download. Libere downloads para este site e tente de novo.',
    );
  };

  return (
    <Sheet
      open={Boolean(post)}
      onClose={onClose}
      title="Comunicado"
      subtitle={post ? `${post.author_name} • ${post.city}/${post.state}` : undefined}
      tall
    >
      {post ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Avatar name={post.author_name} country={post.country_code} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11.5px] font-semibold">{post.author_name}</p>
              <p className="text-[9.5px] text-muted">
                Comunicado • {post.city}/{post.state} •{' '}
                {formatDateTime(post.created_at, post.country_code)}
              </p>
            </div>
            {post.pinned ? (
              <span className="shrink-0 rounded border border-line px-1 py-0.5 text-[8px] uppercase tracking-wide text-muted">
                fixado
              </span>
            ) : null}
          </div>

          {post.media_urls[0] ? (
            <MediaImage
              src={post.media_urls[0]}
              alt={post.title}
              className="max-h-64 w-full rounded-xl object-cover"
            />
          ) : null}

          <div>
            <h2 className="text-[14px] font-semibold leading-snug">{post.title}</h2>
            <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-muted">
              {post.body}
            </p>
          </div>

          {phone ? (
            <a
              href={`https://wa.me/${phone}?text=${encodeURIComponent(
                `Olá! Vi o comunicado "${post.title}" no Arroboi e quero falar com ${post.author_name}.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackLead('whatsapp_click', {})}
              className="btn-primary flex w-full items-center justify-center gap-1.5 text-[11px]"
            >
              <WhatsAppIcon size={13} /> Falar no WhatsApp
            </a>
          ) : null}

          <section className="rounded-xl border border-line p-2.5" aria-label="Lembrete do comunicado">
            <div className="flex items-center gap-1.5">
              <BellIcon size={13} />
              <p className="text-[11.5px] font-semibold">Criar lembrete</p>
            </div>
            <p className="mt-1 text-[9.5px] leading-relaxed text-muted">
              Aviso neste aparelho ({PERMISSION_LABEL[permission]}). Se o navegador bloquear,
              entregamos um arquivo de calendário (.ics) em vez do aviso.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => void schedule('1h')}
                disabled={busy !== null}
                className="rounded-lg border border-line px-2 py-2 text-[10px] font-semibold disabled:opacity-60"
              >
                {busy === '1h' ? 'Salvando…' : 'Em 1 hora'}
              </button>
              <button
                type="button"
                onClick={() => void schedule('amanha')}
                disabled={busy !== null}
                className="rounded-lg border border-line px-2 py-2 text-[10px] font-semibold disabled:opacity-60"
              >
                {busy === 'amanha' ? 'Salvando…' : 'Amanhã, 08:00'}
              </button>
            </div>
            <button
              type="button"
              onClick={manualIcs}
              className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg border border-line-strong px-2 py-2 text-[10px] font-medium text-muted"
            >
              Baixar lembrete (.ics) <ChevronRightIcon size={11} />
            </button>
          </section>
        </div>
      ) : null}
    </Sheet>
  );
}
