import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Lot } from '../types';
import { useAppState } from '../hooks/useAppState';
import { LotCard } from '../components/LotCard';
import { CommentsSheet } from '../components/CommentsSheet';
import { ChevronLeftIcon } from '../components/Icons';
import { diverseLotCovers } from '../lib/media';

export default function Saved() {
  const state = useAppState();
  const navigate = useNavigate();
  const [commentLot, setCommentLot] = useState<Lot | null>(null);
  const saved = useMemo(
    () => state.lots.filter((lot) => state.liked[lot.id] && lot.is_active),
    [state.lots, state.liked],
  );
  const covers = useMemo(() => diverseLotCovers(saved), [saved]);

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <h1 className="text-[13.5px] font-semibold">Lotes salvos</h1>
        <span className="ml-auto text-[10px] text-faint">{saved.length} favoritos</span>
      </header>

      <main className="scroll-area px-4">
        <p className="mt-2 text-[10.5px] text-muted">
          Curtidas e lotes salvos ficam neste dispositivo e, com sua conta conectada, acompanham
          você entre sessões.
        </p>
        <div className="mt-3 space-y-3">
          {saved.map((lot) => (
            <LotCard
              key={lot.id}
              lot={lot}
              location={state.location}
              coverSrc={covers[lot.id]}
              onOpenComments={(selected) => setCommentLot(selected)}
            />
          ))}
        </div>
        {saved.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line-strong p-6 text-center">
            <p className="text-[12px] font-semibold">Nenhum lote salvo</p>
            <p className="mt-1 text-[10.5px] text-muted">
              Toque no coração dos lotes que você quer acompanhar.
            </p>
            <button type="button" onClick={() => navigate('/')} className="btn-secondary mt-3 px-4 text-[11px]">
              Explorar o feed
            </button>
          </div>
        ) : null}
      </main>

      <CommentsSheet lot={commentLot} onClose={() => setCommentLot(null)} />
    </>
  );
}
