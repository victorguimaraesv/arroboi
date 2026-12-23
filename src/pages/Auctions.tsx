import { useMemo, useState } from 'react';
import type { CountryScope, Lot } from '../types';
import { Header } from '../components/Header';
import { LotCard } from '../components/LotCard';
import { LocationSheet } from '../components/LocationSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import { SponsorSlot } from '../components/SponsorSlot';
import { LegalNotice } from '../components/LegalNotice';
import { useAppState } from '../hooks/useAppState';
import { matchesLocation, sortFeed } from '../lib/geo';
import { isLotVisible, isExpired } from '../lib/lotStatus';
import { diverseLotCovers } from '../lib/media';
import { formatNumber } from '../lib/format';
import { GavelIcon } from '../components/Icons';

type Agenda = 'live' | 'upcoming' | 'all' | 'history';

export default function Auctions() {
  const state = useAppState();
  const [agenda, setAgenda] = useState<Agenda>('live');
  const [country, setCountry] = useState<CountryScope>('ALL');
  const [locationOpen, setLocationOpen] = useState(false);
  const [commentLot, setCommentLot] = useState<Lot | null>(null);

  const auctions = useMemo(() => {
    const now = Date.now();
    const base = state.lots.filter(
      (lot) =>
        lot.source_type === 'leilao' &&
        matchesLocation(lot, state.location) &&
        (country === 'ALL' || lot.country_code === country),
    );
    if (agenda === 'history') {
      return sortFeed(base.filter((lot) => isExpired(lot, now))).slice(0, 40);
    }
    const current = base.filter((lot) => isLotVisible(lot, now));
    const filtered = agenda === 'all' ? current : current.filter((lot) => lot.auction_status === agenda);
    return sortFeed(filtered);
  }, [state.lots, state.location, agenda, country]);

  const liveCount = state.lots.filter(
    (lot) =>
      isLotVisible(lot) && lot.auction_status === 'live' && matchesLocation(lot, state.location),
  ).length;

  const visibleCount = state.lots.filter((lot) => isLotVisible(lot)).length;
  // Cards vizinhos não repetem a mesma foto (mesma regra do feed).
  const covers = useMemo(() => diverseLotCovers(auctions), [auctions]);

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)}>
        <div className="mt-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <GavelIcon size={14} />
            <span>
              <strong className="font-semibold text-ink">{liveCount}</strong>{' '}
              {liveCount === 1 ? 'leilão ao vivo agora' : 'leilões ao vivo agora'}
            </span>
          </div>
          <span className="text-[9.5px] text-faint">
            {formatNumber(visibleCount)} lotes ativos na base
          </span>
        </div>
      </Header>

      <main className="scroll-area px-4">
        <div className="mt-3 flex gap-1.5">
          {(
            [
              { key: 'live', label: 'Ao vivo' },
              { key: 'upcoming', label: 'Próximos' },
              { key: 'all', label: 'Todos' },
              { key: 'history', label: 'Encerrados' },
            ] as { key: Agenda; label: string }[]
          ).map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setAgenda(option.key)}
              className={`chip flex-1 justify-center ${
                agenda === option.key ? 'chip-active' : ''
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {agenda === 'history' ? (
          <p className="mt-2 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] leading-relaxed text-muted">
            Histórico: leilões encerrados ou vencidos ficam fora do feed e da agenda principal.
            Confirme sempre o resultado e o regulamento direto com a leiloeira.
          </p>
        ) : null}

        <div className="mt-1.5 flex gap-1.5">
          {(
            [
              { key: 'ALL', label: 'BR + PY' },
              { key: 'BR', label: 'Brasil' },
              { key: 'PY', label: 'Paraguai' },
            ] as { key: CountryScope; label: string }[]
          ).map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setCountry(option.key)}
              className={`chip flex-1 justify-center ${
                country === option.key ? 'chip-active' : ''
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          Leilões oficiais de leiloeiras e consignatárias. O Arroboi agrega a agenda e o chat do
          lote; lances, pagamento e documentação são fechados na leiloeira.
        </p>

        <SponsorSlot slot="auction_header" />

        <div className="mt-3 space-y-3">
          {auctions.map((lot) => (
            <div key={lot.id} className="space-y-3">
              <LotCard
                lot={lot}
                location={state.location}
                coverSrc={covers[lot.id]}
                onOpenComments={(selected) => setCommentLot(selected)}
              />
            </div>
          ))}
        </div>

        {auctions.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line-strong p-6 text-center">
            <p className="text-[12.5px] font-semibold">Nenhum leilão nesta agenda</p>
            <p className="mt-1 text-[11px] text-muted">
              Troque para “Todos” ou ajuste a praça e o país no topo.
            </p>
          </div>
        ) : null}

        <div className="mt-4 pb-2">
          <LegalNotice variant="footer" />
        </div>
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
      <CommentsSheet lot={commentLot} onClose={() => setCommentLot(null)} />
    </>
  );
}
