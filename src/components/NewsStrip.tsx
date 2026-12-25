import { Link } from 'react-router-dom';
import { NewsCard } from './NewsCard';
import { useNow } from '../hooks/useNow';
import { useNewsFeed } from '../hooks/useNewsFeed';
import { formatDateTime } from '../lib/format';
import { NEWS_CREDIT, NEWS_SOURCES } from '../data/newsSources';
import { RefreshIcon } from './Icons';

/**
 * Notícias da pecuária dentro do feed: Brasil + Paraguai.
 * A barra de portais acompanhados vem no topo (leitura rápida + atalho para
 * filtrar em Notícias); abaixo, os resumos com crédito "Redação Arroboi" e link
 * discreto para a matéria original. Se a leitura ao vivo falhar, o bloco avisa
 * de forma honesta — nada é inventado.
 */
export function NewsStrip() {
  const now = useNow();
  const { items, status, checked_at, failures, error, refresh } = useNewsFeed();
  const top = (() => {
    const head = items.slice(0, 3);
    if (head.some((item) => item.country_code === 'PY')) return head;
    const firstPy = items.find((item) => item.country_code === 'PY');
    return firstPy ? [...head.slice(0, 2), firstPy] : head;
  })();
  const loading = status === 'loading' && items.length === 0;

  return (
    <section className="card mt-3 p-3 shadow-card" aria-label="Notícias da pecuária">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13.5px] font-bold leading-tight tracking-tight">Notícias do gado</p>
          <p className="mt-0.5 text-[9.5px] font-medium text-muted">
            Brasil + Paraguai • resumos da {NEWS_CREDIT}
          </p>
        </div>
        <Link
          to="/noticias"
          className="shrink-0 rounded-full border border-line-strong px-2.5 py-1 text-[9.5px] font-semibold text-ink active:scale-95"
        >
          Ver todas
        </Link>
      </div>

      {/* Portais acompanhados no topo: visibilidade + atalho de filtro por portal. */}
      <p className="mt-2.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted">
        Portais acompanhados
      </p>
      <div className="-mx-1 mt-1 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar">
        {NEWS_SOURCES.map((source) => (
          <Link
            key={source.id}
            to={`/noticias?portal=${source.id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line-strong bg-surface-2 px-2 py-[3px] text-[9px] font-semibold leading-none text-ink"
            aria-label={`Filtrar notícias do ${source.badge}`}
          >
            <span className="text-[8px] font-bold text-muted">{source.country}</span>
            {source.badge}
          </Link>
        ))}
      </div>

      {status === 'live' && checked_at ? (
        <p className="mt-1 text-[8.5px] font-medium text-muted">
          Lido ao vivo dos portais • {formatDateTime(checked_at, 'BR')}
          {failures.length ? ` • sem resposta: ${failures.map((f) => f.badge ?? f.source_id).join(', ')}` : ''}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-2 grid gap-2" aria-hidden="true">
          {[0, 1].map((index) => (
            <div key={index} className="h-20 animate-pulse rounded-xl border border-line bg-surface-2" />
          ))}
        </div>
      ) : null}

      <div className="mt-2 grid gap-2">
        {top.map((item) => (
          <NewsCard key={item.id} item={item} now={now} compact />
        ))}
      </div>

      {status === 'fallback' ? (
        <div className="mt-2 rounded-xl border border-dashed border-line-strong px-2.5 py-2">
          <p className="text-[9.5px] leading-relaxed text-ink/80">
            Não foi possível atualizar agora{error ? ` (${error})` : ''}. Exibindo a curadoria do
            Arroboi com data, resumo e link para cada portal.
          </p>
          <button
            type="button"
            onClick={refresh}
            className="btn-secondary mt-1.5 inline-flex items-center gap-1 px-3 text-[10px]"
          >
            <RefreshIcon size={11} /> Atualizar
          </button>
        </div>
      ) : null}

      {status === 'empty' ? (
        <div className="mt-2 rounded-xl border border-dashed border-line-strong px-2.5 py-3 text-center">
          <p className="text-[10.5px] font-semibold">Nenhuma notícia carregada agora</p>
          <p className="mt-1 text-[9.5px] leading-relaxed text-muted">
            Os portais não responderam ou limitaram a leitura. Tente atualizar em instantes ou abra
            os portais diretamente em Notícias.
          </p>
          <button
            type="button"
            onClick={refresh}
            className="btn-secondary mt-2 inline-flex items-center gap-1 px-3 text-[10px]"
          >
            <RefreshIcon size={11} /> Atualizar
          </button>
        </div>
      ) : null}

      <p className="mt-2 text-[8.5px] leading-relaxed text-muted">
        Resumos assinados pela {NEWS_CREDIT}, com link opcional para a matéria original. Não é
        recomendação de compra, venda ou investimento.
      </p>
    </section>
  );
}

