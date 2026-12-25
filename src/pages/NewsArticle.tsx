import { Link, useNavigate, useParams } from 'react-router-dom';
import { NEWS_CREDIT, NEWS_THEME_LABEL } from '../data/newsSources';
import { formatDateTime, timeAgo } from '../lib/format';
import { LegalNotice } from '../components/LegalNotice';
import { CountryTag } from '../components/NewsCard';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalIcon,
  InfoIcon,
} from '../components/Icons';
import { useNow } from '../hooks/useNow';
import { useNewsFeed } from '../hooks/useNewsFeed';

export default function NewsArticle() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const now = useNow();
  const { items, status } = useNewsFeed();
  const item = items.find((news) => news.slug === slug || news.id === slug);

  if (!item) {
    return (
      <>
        <ArticleTopBar onBack={() => navigate(-1)} />
        <main className="scroll-area px-4">
          <div className="card mt-4 p-4 text-center">
            <p className="text-[13px] font-semibold">
              {status === 'loading' ? 'Carregando notícia…' : 'Notícia não encontrada'}
            </p>
            {status === 'loading' ? null : (
              <p className="mt-1 text-[11px] text-muted">
                O item pode ter saído do feed. Veja a lista atualizada de notícias do gado.
              </p>
            )}
            <Link to="/noticias" className="btn-secondary mt-3 w-full text-[11px]">
              Voltar para notícias
            </Link>
          </div>
        </main>
      </>
    );
  }

  const badge = item.source_badge ?? item.source_name;
  const credit = item.credit ?? NEWS_CREDIT;

  return (
    <>
      <ArticleTopBar onBack={() => navigate(-1)} />
      <main className="scroll-area px-4">
        <article className="mt-3 pb-3">
          <div className="flex flex-wrap items-center gap-1.5 text-[9px] text-faint">
            <CountryTag item={item} />
            <span className="rounded-full border border-line-strong px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-ink">
              {badge}
            </span>
            <span className="rounded border border-line px-1.5 py-0.5 uppercase tracking-wide">
              {NEWS_THEME_LABEL[item.theme]}
            </span>
            {item.live ? (
              <span className="rounded-full bg-invert px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-ink-invert">
                ao vivo
              </span>
            ) : null}
            <span>•</span>
            <span>{formatDateTime(item.published_at, 'BR')}</span>
            <span>•</span>
            <span>{timeAgo(item.published_at, now)}</span>
          </div>

          <h1 className="mt-2 text-[20px] font-bold leading-tight tracking-tight">{item.title}</h1>

          <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
            Por {credit}
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-ink/90">{item.summary}</p>

          {item.body?.length ? (
            <div className="mt-3 space-y-3">
              {item.body.map((paragraph) => (
                <p key={paragraph} className="text-[12px] leading-relaxed text-ink/90">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}

          <p className="mt-3 text-[9.5px] text-faint">
            {credit} • {formatDateTime(item.published_at, 'BR')}
            {item.body?.length ? ` • ${item.reading_minutes} min de leitura` : ''}
          </p>

          {item.source_url ? (
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary mt-4 flex w-full items-center justify-center gap-1.5 text-[11px]"
            >
              Ler a matéria original no {badge}
              <ExternalIcon size={12} />
            </a>
          ) : null}

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-surface-2 p-2.5 text-[9.5px] leading-relaxed text-muted">
            <InfoIcon size={12} className="mt-0.5 shrink-0" />
            <span>
              Resumo escrito pela {credit} com base na matéria publicada pelo portal. Confirme
              números, condições sanitárias e documentos diretamente na fonte e com o
              vendedor/leiloeira.
            </span>
          </div>

          <Link to="/noticias" className="btn-secondary mt-3 w-full text-[11px]">
            Ver todas as notícias
          </Link>
          <div className="mt-3">
            <LegalNotice variant="footer" />
          </div>
        </article>
      </main>
    </>
  );
}

function ArticleTopBar({ onBack }: { onBack: () => void }) {
  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className="rounded-full border border-line p-1.5"
      >
        <ChevronLeftIcon size={16} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold">Notícias do gado</p>
        <p className="text-[9px] text-muted">Resumo com link para a fonte</p>
      </div>
      <Link to="/noticias" aria-label="Ver todas as notícias" className="rounded-full border border-line p-1.5">
        <ChevronRightIcon size={16} />
      </Link>
    </header>
  );
}
