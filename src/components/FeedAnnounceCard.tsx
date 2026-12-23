import { Link } from 'react-router-dom';
import { PlusIcon, TagIcon } from './Icons';

/**
 * CTA de anúncio intercalado no feed (estava só no rodapé/menu).
 * Publicar é gratuito nesta fase: sem plano, sem Pix e sem comissão.
 */
export function FeedAnnounceCard() {
  return (
    <section className="card mt-3 overflow-hidden p-3" aria-label="Anunciar no Arroboi">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold leading-tight">Anuncie o seu gado</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
            Venda direta, leilão ou aviso: publicar é grátis e não tem comissão sobre a venda.
          </p>
        </div>
      </div>

      <Link
        to="/publicar"
        className="btn-primary mt-2 w-full px-2 text-[10.5px] leading-tight"
      >
        <PlusIcon size={14} /> ANUNCIAR MEU GADO (1 a 1000+ cab.) · GRÁTIS
      </Link>

      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
        <Link
          to="/publicar?kind=venda"
          className="flex items-center justify-center rounded-lg border border-line px-1 py-1.5 text-[9.5px] font-medium text-muted"
        >
          Venda
        </Link>
        <Link
          to="/publicar?kind=leilao"
          className="flex items-center justify-center rounded-lg border border-line px-1 py-1.5 text-[9.5px] font-medium text-muted"
        >
          Leilão
        </Link>
        <Link
          to="/publicar?kind=aviso"
          className="flex items-center justify-center gap-1 rounded-lg border border-line px-1 py-1.5 text-[9.5px] font-medium text-muted"
        >
          <TagIcon size={10} /> Aviso
        </Link>
      </div>
    </section>
  );
}
