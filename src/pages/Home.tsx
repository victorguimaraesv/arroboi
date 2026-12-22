import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Lot } from '../types';
import { Header } from '../components/Header';
import { SearchBar } from '../components/SearchBar';
import { AssistantCard } from '../components/AssistantCard';
import { QuickFilters, matchesQuickFilter, type QuickFilterKey } from '../components/QuickFilters';
import { LotCard } from '../components/LotCard';
import { SponsorSlot, CommercialSlots } from '../components/SponsorSlot';
import { MediaImage } from '../components/MediaImage';
import { LegalNotice } from '../components/LegalNotice';
import { LocationSheet } from '../components/LocationSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import { NewsStrip } from '../components/NewsStrip';
import {
  DEFAULT_FEED_FILTERS,
  FeedFilterButton,
  FeedFilterSheet,
  activeFilterCount,
  type FeedFilterState,
} from '../components/FeedFilterSheet';
import { useAppState } from '../hooks/useAppState';
import { filterLots, locationSummary, matchesLocation, matchesQuery, sortFeed } from '../lib/geo';
import { isFeaturedActive, isLotVisible } from '../lib/lotStatus';
import { PostCard } from '../components/PostCard';
import { geneticBadge, isGeneticLot } from '../data/categories';
import { formatMoney } from '../lib/format';
import { trackLead } from '../lib/actions';

export default function Home() {
  const state = useAppState();
  const navigate = useNavigate();
  const [locationOpen, setLocationOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<QuickFilterKey>('all');
  const [commentLot, setCommentLot] = useState<Lot | null>(null);
  const [filters, setFilters] = useState<FeedFilterState>(DEFAULT_FEED_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [listening, setListening] = useState(false);

  const feed = useMemo(() => {
    const minPrice = filters.minPrice ? Number(filters.minPrice) : null;
    const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null;
    const filtered = filterLots(state.lots, {
      query,
      country: state.location.country,
      category: filters.category,
      sourceType: 'all',
      onlyActiveAuctions: false,
      minPriceBrl: minPrice,
      maxPriceBrl: maxPrice,
      modality: filters.modality,
      sort: filters.sort,
      location: state.location,
    }).filter((lot) => matchesQuickFilter(lot, chip) && matchesQuery(lot, query));
    return filters.sort === 'recent' ? sortFeed(filtered) : filtered;
  }, [state.lots, state.location, filters, chip, query]);

  const geneticLots = useMemo(
    () =>
      state.lots
        .filter(
          (lot) => isLotVisible(lot) && isGeneticLot(lot) && matchesLocation(lot, state.location),
        )
        .slice(0, 4),
    [state.lots, state.location],
  );

  const postsInFeed = useMemo(() => {
    const labelFiltering =
      chip !== 'all' ||
      filters.category !== 'all' ||
      filters.modality !== 'all' ||
      Boolean(filters.minPrice || filters.maxPrice);
    if (labelFiltering) return [];
    const term = query.trim().toLowerCase();
    return state.posts
      .filter((post) => {
        if (!post.is_active) return false;
        if (post.country_code !== 'BR' && post.country_code !== 'PY') return false;
        if (state.location.country !== 'ALL' && post.country_code !== state.location.country) {
          return false;
        }
        if (!term) return true;
        return `${post.title} ${post.body} ${post.city} ${post.state} ${post.author_name}`
          .toLowerCase()
          .includes(term);
      })
      .slice(0, 6);
  }, [state.posts, state.location, chip, filters, query]);

  const feedItems = useMemo(() => {
    const items = [
      ...feed.map((lot) => ({
        kind: 'lot' as const,
        id: lot.id,
        at: Date.parse(lot.created_at) || 0,
        featured: isFeaturedActive(lot),
        lot,
      })),
      ...postsInFeed.map((post) => ({
        kind: 'post' as const,
        id: post.id,
        at: Date.parse(post.created_at) || 0,
        featured: post.pinned,
        post,
      })),
    ];
    return items.sort((a, b) => Number(b.featured) - Number(a.featured) || b.at - a.at);
  }, [feed, postsInFeed]);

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
          onSelect={(key) => {
            setChip(key);
            setFilters((current) => ({ ...current, category: 'all', modality: 'all' }));
          }}
          location={state.location}
        />

        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-[9.5px] text-faint">
            {feed.length} {feed.length === 1 ? 'anúncio' : 'anúncios'} • Brasil + Paraguai
          </p>
          <FeedFilterButton
            count={activeFilterCount(filters)}
            onClick={() => setFilterOpen(true)}
          />
        </div>

        <LegalNotice variant="feed" />

        <div className="mt-3 space-y-3">
          {feedItems.map((item, index) => (
            <div key={`${item.kind}-${item.id}`} className="space-y-3">
              {item.kind === 'lot' ? (
                <LotCard
                  lot={item.lot}
                  location={state.location}
                  onOpenComments={(selected) => setCommentLot(selected)}
                />
              ) : (
                <PostCard post={item.post} />
              )}
              {item.kind === 'lot' ? (
                <>
                  <SponsorSlot slot="feed_inline" index={index} />
                  {index === 2 ? <NewsStrip /> : null}
                  {index === 3 && geneticLots.length ? (
                <section className="card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-semibold">Genética em destaque</p>
                      <p className="text-[9px] text-faint">Touros, matrizes e sêmen</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFilters((current) => ({ ...current, modality: 'genetica' }));
                        setChip('all');
                      }}
                      className="text-[10px] font-medium underline underline-offset-2"
                    >
                      Filtrar
                    </button>
                  </div>
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {geneticLots.map((lot) => (
                      <button
                        key={lot.id}
                        type="button"
                        onClick={() => navigate(`/lote/${lot.id}`)}
                        className="w-40 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2 text-left"
                      >
                        <MediaImage
                          src={lot.media_urls[0]}
                          alt={lot.title}
                          className="h-20 w-full object-cover"
                        />
                        <span className="block px-2 pb-2 pt-1.5">
                          <span className="block truncate text-[10px] font-semibold">
                            {lot.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[8.5px] text-muted">
                            {geneticBadge(lot) ?? lot.category_label}
                          </span>
                          <span className="mt-0.5 block text-[9px] font-semibold">
                            {formatMoney(lot.price, lot.currency)}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
                </>
              ) : null}
            </div>
          ))}
        </div>

        {feedItems.length === 0 ? (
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

        <CommercialSlots />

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
      <FeedFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        value={filters}
        onApply={(next) => {
          setFilters(next);
          if (next.category !== 'all' || next.modality !== 'all') setChip('all');
        }}
        onOpenLocation={() => {
          setFilterOpen(false);
          setLocationOpen(true);
        }}
        locationLabel={locationSummary(state.location)}
      />
    </>
  );
}
