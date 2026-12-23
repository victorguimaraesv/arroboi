import { Link, useNavigate, useParams } from 'react-router-dom';
import { NEWS, NEWS_THEME_LABEL } from '../data/news';
import { countryFlag, formatDateTime, timeAgo } from '../lib/format';
import { LegalNotice } from '../components/LegalNotice';
import { ChevronLeftIcon, ChevronRightIcon, InfoIcon } from '../components/Icons';
import { useNow } from '../hooks/useNow';

export default function NewsArticle() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const now = useNow();
  const item = NEWS.find((news) => news.slug === slug || news.id === slug);

  if (!item) {
    return (
      <>
        <ArticleTopBar onBack={() => navigate(-1)} />
        <main className="scroll-area px-4">
          <div className="card mt-4 p-4 text-center">
            <p className="text-[13px] font-semibold">Notícia não encontrada</p>
            <p className="mt-1 text-[11px] text-muted">O conteúdo pode ter sido removido da curadoria.</p>
            <Link to="/noticias" className="btn-secondary mt-3 w-full text-[11px]">
              Voltar para notícias
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <ArticleTopBar onBack={() => navigate(-1)} />
      <main className="scroll-area px-4">
        <article className="mt-3 pb-3">
          <div className="flex flex-wrap items-center gap-1.5 text-[9px] text-faint">
            <span className="rounded border border-line px-1.5 py-0.5 uppercase tracking-wide">
              {NEWS_THEME_LABEL[item.theme]}
            </span>
            <span>{countryFlag(item.country_code === 'ALL' ? 'BR' : item.country_code)}</span>
            <span>{item.country_code === 'ALL' ? 'BR + PY' : item.country_code}</span>
            <span>•</span>
            <span>{timeAgo(item.published_at, now)}</span>
          </div>

          <h1 className="mt-2 text-[20px] font-bold leading-tight tracking-tight">{item.title}</h1>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.summary}</p>
          <p className="mt-2 text-[9.5px] text-faint">
            {item.source_name} •{' '}
            {formatDateTime(item.published_at, item.country_code === 'ALL' ? 'BR' : item.country_code)}{' '}
            • {item.reading_minutes} min de leitura
          </p>

          <div className="mt-4 space-y-3">
            {item.body.map((paragraph) => (
              <p key={paragraph} className="text-[12px] leading-relaxed text-ink/90">
                {paragraph}
              </p>
            ))}
          </div>

          {item.source_url ? (
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary mt-4 w-full text-[11px]"
            >
              Abrir fonte externa <ChevronRightIcon size={12} />
            </a>
          ) : null}

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-2 p-2.5 text-[9.5px] leading-relaxed text-muted">
            <InfoIcon size={12} className="mt-0.5 shrink-0" />
            <span>
              Curadoria Arroboi com base em fontes públicas do setor. Confirme números, condições
              sanitárias e documentos diretamente na fonte e com o vendedor/leiloeira.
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
      <div>
        <p className="text-[12.5px] font-semibold">Notícias do Agro</p>
        <p className="text-[9px] text-muted">Leitura completa</p>
      </div>
    </header>
  );
}
