import type { SellerPost } from '../types';
import { Avatar } from './PriceSparkline';
import { MediaImage } from './MediaImage';
import { normalizeWhatsApp } from '../lib/whatsapp';
import { timeAgo, countryLabel } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { ChevronRightIcon, WhatsAppIcon } from './Icons';
import { trackLead } from '../lib/actions';

/**
 * Aviso/comunicado do vendedor: não é lote, não tem preço e não entra em filtro
 * de categoria. No feed aparece em modo `compact` (posição secundária) e abre
 * o detalhe com lembrete via `onOpen`.
 */
export function PostCard({
  post,
  compact = false,
  onOpen,
}: {
  post: SellerPost;
  compact?: boolean;
  onOpen?: () => void;
}) {
  const phone = normalizeWhatsApp(post.author_whatsapp);
  const hasPhone = Boolean(phone);
  const now = useNow();
  const message = encodeURIComponent(
    `Olá! Vi o aviso "${post.title}" no Arroboi (${post.city}/${post.state}) e quero falar com ${post.author_name}.`,
  );
  const media = post.media_urls[0];

  if (compact) {
    return (
      <article
        className="rounded-xl border border-line bg-surface p-2"
        aria-label={`Comunicado de ${post.author_name}`}
      >
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="flex min-w-0 flex-1 items-start gap-2 text-left"
          >
            {media ? (
              <MediaImage
                src={media}
                alt={post.title}
                loading="lazy"
                className="h-12 w-16 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <Avatar name={post.author_name} country={post.country_code} size={32} />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[9px] text-muted">
                Comunicado • {post.author_name} • {timeAgo(post.created_at, now)}
              </span>
              <span className="block truncate text-[11px] font-semibold leading-snug">
                {post.title}
              </span>
              <span className="mt-0.5 line-clamp-2 block text-[9.5px] leading-relaxed text-muted">
                {post.body}
              </span>
            </span>
          </button>
          {hasPhone ? (
            <a
              href={`https://wa.me/${phone}?text=${message}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackLead('whatsapp_click', {})}
              aria-label={`Falar no WhatsApp com ${post.author_name}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line"
            >
              <WhatsAppIcon size={13} />
            </a>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <article className="card overflow-hidden" aria-label={`Comunicado de ${post.author_name}`}>
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <Avatar name={post.author_name} country={post.country_code} size={28} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold">{post.author_name}</p>
          <p className="text-[9px] text-muted">
            Comunicado • {post.city}, {countryLabel(post.country_code)} • {timeAgo(post.created_at, now)}
          </p>
        </div>
        {post.pinned ? (
          <span className="rounded border border-line px-1 py-0.5 text-[8px] uppercase tracking-wide text-muted">
            fixado
          </span>
        ) : null}
      </div>

      {media ? (
        <MediaImage
          src={media}
          alt={post.title}
          loading="lazy"
          className="aspect-[16/9] w-full object-cover"
        />
      ) : null}

      <div className="px-3 pt-2.5">
        <h3 className="text-[13.5px] font-semibold leading-snug">{post.title}</h3>
        <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-muted">{post.body}</p>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="mt-1.5 inline-flex items-center gap-0.5 text-[10px] font-medium underline underline-offset-2"
          >
            Abrir comunicado <ChevronRightIcon size={11} />
          </button>
        ) : null}
      </div>

      <div className="px-3 pb-3 pt-2">
        {hasPhone ? (
          <a
            href={`https://wa.me/${phone}?text=${message}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackLead('whatsapp_click', {})}
            className="btn-secondary flex w-full items-center justify-center gap-1.5 text-[11px]"
          >
            <WhatsAppIcon size={13} /> Falar no WhatsApp
          </a>
        ) : (
          <p className="rounded-lg border border-dashed border-line px-2 py-1.5 text-center text-[9.5px] text-faint">
            Vendedor não informou WhatsApp neste aviso.
          </p>
        )}
      </div>
    </article>
  );
}
