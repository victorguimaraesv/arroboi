import type { SellerPost } from '../types';
import { Avatar } from './PriceSparkline';
import { MediaImage } from './MediaImage';
import { formatWhatsApp, normalizeWhatsApp } from '../lib/whatsapp';
import { timeAgo, countryLabel } from '../lib/format';
import { WhatsAppIcon } from './Icons';
import { trackLead } from '../lib/actions';

/**
 * Aviso/comunicado do vendedor no feed: não é lote, não tem preço e não entra
 * em filtro de categoria. O contato é o WhatsApp do próprio vendedor.
 */
export function PostCard({ post }: { post: SellerPost }) {
  const phone = normalizeWhatsApp(post.author_whatsapp);
  const hasPhone = Boolean(phone);
  const message = encodeURIComponent(
    `Olá! Vi o aviso "${post.title}" no Arroboi (${post.city}/${post.state}) e quero falar com ${post.author_name}.`,
  );

  return (
    <article className="card overflow-hidden" aria-label={`Comunicado de ${post.author_name}`}>
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <Avatar name={post.author_name} country={post.country_code} size={28} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold">{post.author_name}</p>
          <p className="text-[9px] text-muted">
            Comunicado • {post.city}, {countryLabel(post.country_code)} • {timeAgo(post.created_at)}
          </p>
        </div>
        {post.pinned ? (
          <span className="rounded border border-line px-1 py-0.5 text-[8px] uppercase tracking-wide text-muted">
            fixado
          </span>
        ) : null}
      </div>

      {post.media_urls[0] ? (
        <MediaImage
          src={post.media_urls[0]}
          alt={post.title}
          loading="lazy"
          className="aspect-[16/9] w-full object-cover"
        />
      ) : null}

      <div className="px-3 pt-2.5">
        <h3 className="text-[13.5px] font-semibold leading-snug">{post.title}</h3>
        <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-muted">{post.body}</p>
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
            <WhatsAppIcon size={13} /> WhatsApp {formatWhatsApp(post.author_whatsapp)}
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
