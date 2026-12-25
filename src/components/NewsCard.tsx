import { Link } from 'react-router-dom';
import type { NewsItem } from '../types';
import { NEWS_CREDIT, NEWS_THEME_LABEL } from '../data/newsSources';
import { formatDateTime, timeAgo } from '../lib/format';
import { ExternalIcon } from './Icons';

/** Selo do país da matéria: `BR` ou `PY` (contraste cheio, não lavado). */
export function CountryTag({ item, size = 'sm' }: { item: NewsItem; size?: 'sm' | 'md' }) {
  const code = item.country_code === 'PY' ? 'PY' : 'BR';
  return (
    <span
      className={`inline-flex items-center rounded-md bg-invert font-bold uppercase leading-none tracking-[0.08em] text-ink-invert ${
        size === 'md' ? 'px-1.5 py-1 text-[9.5px]' : 'px-1.5 py-[3px] text-[9px]'
      }`}
      title={code === 'PY' ? 'Notícia do Paraguai' : 'Notícia do Brasil'}
    >
      {code}
    </span>
  );
}

/**
 * Card de notícia da pecuária (Brasil e Paraguai).
 * Hierarquia: país + portal + tema no topo, título forte, resumo denso com
 * contraste de leitura, e no rodapé o crédito "Redação Arroboi" com link
 * discreto para a matéria original (nova aba, `rel="noopener noreferrer"`).
 */
export function NewsCard({
  item,
  now,
  compact = false,
}: {
  item: NewsItem;
  now: Date | number;
  compact?: boolean;
}) {
  const badge = item.source_badge ?? item.source_name;
  const when = formatDateTime(item.published_at, 'BR');
  const credit = item.credit ?? NEWS_CREDIT;
  return (
    <article
      className={`card ${compact ? 'p-3' : 'p-3.5'} shadow-card`}
      aria-label={`Notícia ${badge}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <CountryTag item={item} />
        <span className="rounded-full border border-line-strong bg-surface-2 px-2 py-[3px] text-[9px] font-bold uppercase leading-none tracking-[0.08em] text-ink">
          {badge}
        </span>
        <span className="rounded-full border border-line px-2 py-[3px] text-[9px] font-semibold uppercase leading-none tracking-[0.08em] text-muted">
          {NEWS_THEME_LABEL[item.theme]}
        </span>
        {item.live ? (
          <span className="rounded-full bg-invert px-2 py-[3px] text-[8.5px] font-bold uppercase leading-none tracking-[0.08em] text-ink-invert">
            ao vivo
          </span>
        ) : null}
      </div>

      <Link to={`/noticias/${item.slug}`} className="mt-2 block">
        <h2
          className={`font-bold leading-snug tracking-tight text-ink ${
            compact ? 'text-[13px]' : 'text-[15px]'
          }`}
        >
          {item.title}
        </h2>
      </Link>

      <p
        className={`mt-1.5 leading-relaxed text-ink/80 ${
          compact ? 'line-clamp-3 text-[11px]' : 'text-[12px]'
        }`}
      >
        {item.summary}
      </p>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2">
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[9.5px] font-semibold text-ink">{credit}</span>
          <span className="block truncate text-[8.5px] text-muted" title={when}>
            {when} • {timeAgo(item.published_at, now)}
            {item.body?.length ? ` • ${item.reading_minutes} min` : ''}
          </span>
        </span>
        {item.source_url ? (
          <a
            href={item.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line-strong px-2.5 py-1 text-[9.5px] font-semibold text-ink active:scale-95"
            aria-label={`Ver matéria original no ${badge} em nova aba`}
          >
            Ver original
            <ExternalIcon size={10} />
          </a>
        ) : null}
      </div>
    </article>
  );
}
