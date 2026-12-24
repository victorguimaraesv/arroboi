import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Lot, SellerPost } from '../types';
import { Header } from '../components/Header';
import { SearchBar } from '../components/SearchBar';
import { AssistantCard } from '../components/AssistantCard';
import { QuickFilters, matchesQuickFilter, type QuickFilterKey } from '../components/QuickFilters';
import { LotCard } from '../components/LotCard';
import { PostCard } from '../components/PostCard';
import { PostDetailSheet } from '../components/PostDetailSheet';
import { useToast } from '../components/Toast';
import { FeedAnnounceCard } from '../components/FeedAnnounceCard';
import { PriceBoard } from '../components/PriceBoard';
import { NewsStrip } from '../components/NewsStrip';
import { SponsorSlot, CommercialSlots } from '../components/SponsorSlot';
import { MediaImage } from '../components/MediaImage';
import { LegalNotice } from '../components/LegalNotice';
import { LocationSheet } from '../components/LocationSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import {
  DEFAULT_FEED_FILTERS,
  FeedFilterButton,
  FeedFilterSheet,
  activeFilterCount,
  type FeedFilterState,
} from '../components/FeedFilterSheet';
import { useAppState } from '../hooks/useAppState';
import { store } from '../lib/store';
import { filterLots, locationSummary, matchesLocation, matchesQuery, sortFeed } from '../lib/geo';
import { isLotVisible } from '../lib/lotStatus';
import { diverseLotCovers, lotCover } from '../lib/media';
import { buildFeedBlocks } from '../lib/feed';
import { geneticBadge, isGeneticLot } from '../data/categories';
import { formatMoney } from '../lib/format';
import { trackLead } from '../lib/actions';

/** Faixa horizontal de genética (touros, matrizes e sêmen) no meio do feed. */
function GeneticStrip({
  lots,
  coverOf,
  onFilter,
}: {
  lots: Lot[];
  coverOf: Record<string, string>;
  onFilter: () => void;
}) {
  const navigate = useNavigate();
  return (
    <section className="card p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold">Genética em destaque</p>
          <p className="text-[9px] text-faint">Touros, matrizes e sêmen</p>
        </div>
        <button
          type="button"
          onClick={onFilter}
          className="text-[10px] font-medium underline underline-offset-2"
        >
          Filtrar
        </button>
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {lots.map((lot) => (
          <button
            key={lot.id}
            type="button"
            onClick={() => navigate(`/lote/${lot.id}`)}
            className="w-40 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2 text-left"
          >
            <MediaImage
              src={coverOf[lot.id] ?? lotCover(lot)}
              alt={lot.title}
              className="h-20 w-full object-cover"
            />
            <span className="block px-2 pb-2 pt-1.5">
              <span className="block truncate text-[10px] font-semibold">{lot.title}</span>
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
  );
}

export default function Home() {
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const [locationOpen, setLocationOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<QuickFilterKey>('all');
  const [commentLot, setCommentLot] = useState<Lot | null>(null);
  const [selectedPost, setSelectedPost] = useState<SellerPost | null>(null);
  const [filters, setFilters] = useState<FeedFilterState>(DEFAULT_FEED_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [listening, setListening] = useState(false);

  // `/#cotacoes` (atalho do "Mais") rola até o gráfico de preços do feed.
  const { hash, search } = useLocation();
  useEffect(() => {
    if (hash !== '#cotacoes') return;
    const timer = window.setTimeout(
      () => document.getElementById('cotacoes')?.scrollIntoView({ behavior: 'smooth' }),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [hash]);

  // `/?q=Nelore` (tags clicáveis do perfil público) cai direto na busca do feed.
  useEffect(() => {
    const q = new URLSearchParams(search).get('q');
    if (q === null) return;
    setQuery(q);
  }, [search]);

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

  /** Comunicados: nunca no topo, nunca ordenados por "fixado" à frente dos lotes. */
  const comunicados = useMemo(() => {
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
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 4);
  }, [state.posts, state.location, chip, filters, query]);

  // Capa diferente por lote: acaba com a mesma foto repetida em cards vizinhos.
  const covers = useMemo(() => diverseLotCovers(feed), [feed]);
  const geneticCovers = useMemo(() => diverseLotCovers(geneticLots), [geneticLots]);

  /**
   * Ordem do feed: lote → lote → CTA de anunciar → lotes → cotações → genética
   * → lotes → notícias → lote → comunicados → restante. Com feed curto, os
   * blocos entram no fim do fluxo para não desaparecerem.
   */
  const blocks = useMemo(
    () =>
      feed.length
        ? buildFeedBlocks(feed, {
            genetic: geneticLots.length > 0,
            posts: comunicados.length > 0,
          })
        : [],
    [feed, geneticLots.length, comunicados.length],
  );

  // Só existe "sem lotes" quando há filtro ativo de verdade (não é estado preso).
  const hasActiveFilters =
    Boolean(query.trim()) || chip !== 'all' || activeFilterCount(filters) > 0;

  // Banco ao vivo consultado com sucesso e vazio (0 linhas): o feed mostra o
  // catálogo demo (selo `demo`) ou o estado real vazio, conforme o toggle.
  const liveEmpty =
    state.diagnostics.configured && state.diagnostics.lots.ok && state.diagnostics.lots.rows === 0;
  const demoCatalog = state.diagnostics.demoCatalog;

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

        {liveEmpty ? (
          <section
            className="mt-3 rounded-xl border border-dashed border-line-strong bg-surface px-3 py-2.5"
            aria-label="Aviso de catálogo de demonstração"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10.5px] font-semibold">
                {demoCatalog ? 'Modo demonstração • banco ao vivo vazio' : 'Banco ao vivo sem lotes'}
              </p>
              <span className="shrink-0 rounded-full border border-dashed border-line-strong px-1.5 py-[1px] text-[8px] font-semibold uppercase tracking-wide text-muted">
                demo
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              {demoCatalog
                ? 'public.lots tem 0 linhas (consulta OK, sem erro de RLS/GRANT). Exibindo o catálogo local de exemplo — não são anúncios reais nem transmissões ao vivo.'
                : 'public.lots tem 0 linhas. O feed real está vazio; nenhuma fonte de ingestão está habilitada (ingestion/sources.json segue com URLs example.com).'}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => store.setDemoCatalogVisible(!demoCatalog)}
                className="chip text-[10px]"
              >
                {demoCatalog ? 'Ver banco ao vivo (0)' : 'Ver catálogo demo'}
              </button>
              <Link to="/mais" className="chip text-[10px]">
                Diagnóstico do feed
              </Link>
            </div>
          </section>
        ) : null}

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
          {blocks.map((block, index) => {
            if (block.kind === 'lot') {
              return (
                <div key={`lot-${block.lot.id}`} className="space-y-3">
                  <LotCard
                    lot={block.lot}
                    location={state.location}
                    coverSrc={covers[block.lot.id]}
                    onOpenComments={(selected) => setCommentLot(selected)}
                  />
                  <SponsorSlot slot="feed_inline" index={block.lotIndex} />
                </div>
              );
            }
            if (block.kind === 'announce') {
              return <FeedAnnounceCard key={`announce-${index}`} />;
            }
            if (block.kind === 'price') {
              return (
                <PriceBoard
                  key={`price-${index}`}
                  history={state.priceHistory}
                  location={state.location}
                  source={state.priceSource}
                />
              );
            }
            if (block.kind === 'genetic') {
              return (
                <GeneticStrip
                  key={`genetic-${index}`}
                  lots={geneticLots}
                  coverOf={geneticCovers}
                  onFilter={() => {
                    setFilters((current) => ({ ...current, modality: 'genetica' }));
                    setChip('all');
                  }}
                />
              );
            }
            if (block.kind === 'posts') {
              return (
                <section key={`posts-${index}`} aria-label="Comunicados e avisos">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <p className="text-[9.5px] uppercase tracking-wider text-faint">
                      Comunicados e avisos
                    </p>
                    <span className="text-[9px] text-faint">{comunicados.length}</span>
                  </div>
                  <div className="mt-1.5 space-y-1.5">
                    {comunicados.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        compact
                        onOpen={() => setSelectedPost(post)}
                      />
                    ))}
                  </div>
                </section>
              );
            }
            return <NewsStrip key={`news-${index}`} />;
          })}
        </div>

        {feed.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line-strong p-6 text-center">
            <p className="text-[12.5px] font-semibold">
              {liveEmpty && !hasActiveFilters ? 'Banco ao vivo sem lotes' : 'Nenhum lote nesta combinação'}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {hasActiveFilters
                ? 'Tente “Todos”, amplie o raio na praça ou peça ao Assistente Arroboi IA para buscar em BR + PY.'
                : liveEmpty
                  ? 'public.lots está vazia (0 linhas) e nenhuma fonte de ingestão está habilitada. Publique um lote ou veja o diagnóstico em Mais.'
                  : 'O catálogo está sincronizando. Publique um lote ou volte em instantes.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setChip('all');
                  setQuery('');
                  setFilters(DEFAULT_FEED_FILTERS);
                }}
                className="btn-secondary mt-3 px-4 text-[11px]"
              >
                Limpar filtros
              </button>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Link to="/publicar" className="btn-primary inline-flex px-4 text-[11px]">
                  Publicar meu gado
                </Link>
                {liveEmpty ? (
                  <button
                    type="button"
                    onClick={() => store.setDemoCatalogVisible(!demoCatalog)}
                    className="btn-secondary px-4 text-[11px]"
                  >
                    {demoCatalog ? 'Ver banco ao vivo (0)' : 'Ver catálogo demo'}
                  </button>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {/* Vitrine de publicidade: inventário da casa (src/data/sponsors.ts), não depende
            de haver lote no ar — esconder quando o catálogo está vazio sumia com o bloco. */}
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
      <PostDetailSheet
        post={selectedPost}
        onClose={() => setSelectedPost(null)}
        onToast={(message) => toast.show(message)}
      />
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
