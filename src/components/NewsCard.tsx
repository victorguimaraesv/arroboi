import { Link } from 'react-router-dom';
import type { NewsItem } from '../types';
import { NEWS_CREDIT, NEWS_THEME_LABEL } from '../data/newsSources';
import { formatDateTime, timeAgo } from '../lib/format';
import { ExternalIcon } from './Icons';

/** Selo do país da matéria: `BR` ou `PY`. */
export function CountryTag({ item }: { item: NewsItem }) {
  const code = item.country_code === 'PY' ? 'PY' : 'BR';
  return (
    <span
      className="rounded border border-line px-1 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide"
      title={code === 'PY' ? 'Notícia do Paraguai' : 'Notícia do Brasil'}
    >
      {code}
    </span>
  );
}

/**
 * Card de notícia da pecuária (Brasil e Paraguai).
 * - selo do país (BR/PY), do portal (ABCZ, Valor Agro…) e do tema
 * - data/hora de publicação (fuso de Brasília) + tempo relativo
 * - título e resumo denso (números, prazos, o que muda), assinado pela Redação
 * - link discreto para a matéria original no portal, em nova aba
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
      className={`card ${compact ? 'p-2.5' : 'p-3'}`}
      aria-label={`Notícia ${badge}`}
    >
      <div className="flex flex-wrap items-center gap-1.5 text-[9px] text-faint">
        <CountryTag item={item} />
        <span className="rounded-full border border-line-strong px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-ink">
          {badge}
        </span>
        <span className="rounded border border-line px-1 py-0.5 uppercase tracking-wide">
          {NEWS_THEME_LABEL[item.theme]}
        </span>
        {item.live ? (
          <span className="rounded-full bg-invert px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-ink-invert">
            ao vivo
          </span>
        ) : null}
        <span className="ml-auto whitespace-nowrap" title={when}>
          {when} • {timeAgo(item.published_at, now)}
        </span>
      </div>

      <Link to={`/noticias/${item.slug}`} className="mt-1.5 block">
        <h2
          className={`font-semibold leading-snug ${
            compact ? 'text-[11.5px]' : 'text-[13.5px]'
          }`}
        >
          {item.title}
        </h2>
      </Link>

      <p
        className={`mt-1 leading-relaxed text-muted ${
          compact ? 'line-clamp-3 text-[10px]' : 'text-[11px]'
        }`}
      >
        {item.summary}
      </p>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-[8.5px] text-faint">
          {credit}
          {item.body?.length ? ` • ${item.reading_minutes} min de leitura` : ''}
        </span>
        {item.source_url ? (
          <a
            href={item.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-[9px] font-medium text-muted underline underline-offset-2"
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
