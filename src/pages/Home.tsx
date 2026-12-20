import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Lot } from '../types';
import { Header } from '../components/Header';
import { SearchBar } from '../components/SearchBar';
import { AssistantCard } from '../components/AssistantCard';
import { QuickFilters, matchesQuickFilter, type QuickFilterKey } from '../components/QuickFilters';
import { LotCard } from '../components/LotCard';
import { AdBannerCard } from '../components/AdBannerCard';
import { LegalNotice } from '../components/LegalNotice';
import { LocationSheet } from '../components/LocationSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import { useAppState } from '../hooks/useAppState';
import { matchesLocation, matchesQuery, sortFeed } from '../lib/geo';
import { trackLead } from '../lib/actions';

export default function Home() {
  const state = useAppState();
  const navigate = useNavigate();
  const [locationOpen, setLocationOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<QuickFilterKey>('all');
  const [commentLot, setCommentLot] = useState<Lot | null>(null);
  const [listening, setListening] = useState(false);

  const locationLots = useMemo(
    () => state.lots.filter((lot) => lot.is_active && matchesLocation(lot, state.location)),
    [state.lots, state.location],
  );

  const feed = useMemo(() => {
    const filtered = locationLots.filter(
      (lot) => matchesQuickFilter(lot, chip) && matchesQuery(lot, query),
    );
    return sortFeed(filtered);
  }, [locationLots, chip, query]);

  const banner = state.banners[0];

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)}>
        <div className="mt-2.5">
          <SearchBar
            value={query}
            onChange={setQuery}
            onListeningChange={setListening}
            onSubmit={() => {
              if (query.trim()) trackLead('ai_consult', {});
            }}
          />
        </div>
      </Header>

      <main className="scroll-area px-4">
        <AssistantCard
          location={state.location}
          listening={listening}
          onAsk={() => navigate('/ia?mic=1')}
        />

        <QuickFilters
          lots={state.lots}
          active={chip}
          onSelect={setChip}
          location={state.location}
        />

        <LegalNotice variant="feed" />

        <div className="mt-3 space-y-3">
          {feed.map((lot, index) => (
            <div key={lot.id} className="space-y-3">
              <LotCard
                lot={lot}
                location={state.location}
                onOpenComments={(selected) => setCommentLot(selected)}
              />
              {index === 1 && banner ? <AdBannerCard banner={banner} /> : null}
            </div>
          ))}
        </div>

        {feed.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line-strong p-6 text-center">
            <p className="text-[12.5px] font-semibold">Nenhum lote nesta combinação</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Tente “Todos”, amplie o raio na praça ou peça ao Assistente Arroboi IA para buscar em
              BR + PY.
            </p>
            <button
              type="button"
              onClick={() => {
                setChip('all');
                setQuery('');
              }}
              className="btn-secondary mt-3 px-4 text-[11px]"
            >
              Limpar filtros
            </button>
          </div>
        ) : null}

        <div className="mt-4 space-y-2 pb-2">
          <p className="text-[9.5px] uppercase tracking-wider text-faint">
            {feed.length} lotes ativos • Brasil + Paraguai
          </p>
          <LegalNotice variant="footer" />
          <p className="text-[9.5px] text-faint">
            Cotações BRL/USD/PYG são estimativas para filtro e ordenação — confirme o câmbio com o
            vendedor.
          </p>
          <p className="pt-1 text-[9.5px] tracking-wide text-faint">
            Desenvolvido por Victor Guimarães
          </p>
        </div>
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
      <CommentsSheet lot={commentLot} onClose={() => setCommentLot(null)} />
    </>
  );
}
