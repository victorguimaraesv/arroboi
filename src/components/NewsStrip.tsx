import { Link } from 'react-router-dom';
import { NewsCard } from './NewsCard';
import { useNow } from '../hooks/useNow';
import { useNewsFeed } from '../hooks/useNewsFeed';
import { formatDateTime } from '../lib/format';
import { NEWS_CREDIT } from '../data/newsSources';
import { RefreshIcon } from './Icons';

/**
 * Notícias da pecuária dentro do feed: Brasil + Paraguai.
 * Lê `/api/news` (ao vivo) e mantém a curadoria verificada com data, crédito
 * "Redação Arroboi" e link discreto para a matéria original. Se a leitura
 * falhar, o bloco avisa de forma honesta — nada é inventado.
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
    <section className="card mt-3 p-3" aria-label="Notícias da pecuária">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold">Notícias do gado</p>
          <p className="text-[9px] text-faint">
            Brasil + Paraguai • ABCZ, Canal Rural, ABIEC, Valor Agro, ARP e mais
          </p>
        </div>
        <Link to="/noticias" className="shrink-0 text-[10px] font-medium underline underline-offset-2">
          Ver todas
        </Link>
      </div>

      {status === 'live' && checked_at ? (
        <p className="mt-1 text-[8.5px] text-faint">
          Lido ao vivo dos portais • {formatDateTime(checked_at, 'BR')}
          {failures.length ? ` • sem resposta: ${failures.map((f) => f.badge ?? f.source_id).join(', ')}` : ''}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-2 grid gap-2" aria-hidden="true">
          {[0, 1].map((index) => (
            <div key={index} className="h-16 animate-pulse rounded-xl border border-line bg-surface-2" />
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
          <p className="text-[9.5px] leading-relaxed text-muted">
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

      <p className="mt-2 text-[8.5px] leading-relaxed text-faint">
        Resumos assinados pela {NEWS_CREDIT}, com link opcional para a matéria original. Não é
        recomendação de compra, venda ou investimento.
      </p>
    </section>
  );
}

