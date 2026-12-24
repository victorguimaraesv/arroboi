import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';
import { Avatar } from '../components/PriceSparkline';
import { LotCard } from '../components/LotCard';
import { ChevronLeftIcon } from '../components/Icons';
import { recordProfileView } from '../lib/actions';
import { professionBadges } from '../data/professions';
import { isLotVisible } from '../lib/lotStatus';
import { diverseLotCovers } from '../lib/media';

/** Fileira de tags clicáveis do Produtor Rural (ciclos, manejo, raças). */
function PublicTagRow({ label, items }: { label: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-1 text-[9px] text-faint">
      <span className="font-medium uppercase tracking-wide">{label}</span>
      {items.map((tag) => (
        <Link
          key={tag}
          to={`/?q=${encodeURIComponent(tag)}`}
          title={`Buscar lotes por ${tag}`}
          className="rounded-full border border-line px-1.5 py-[1px] text-[9px] text-muted active:bg-surface-2"
        >
          {tag}
        </Link>
      ))}
    </p>
  );
}

export default function PublicProfile() {
  const { id } = useParams();
  const state = useAppState();
  const navigate = useNavigate();
  const profile = state.profiles.find((item) => item.id === id);
  const isMine = Boolean(id) && id === state.me.id;

  // Visita: só conta com sessão autenticada, nunca no próprio perfil e uma vez
  // por sessão do navegador (ver lib/profileViews.ts). Anônimo não gera número.
  useEffect(() => {
    if (!id || isMine) return;
    void recordProfileView(id);
  }, [id, isMine]);

  const lots = useMemo(
    () =>
      state.lots.filter(
        (lot) => lot.owner_profile_id === id && isLotVisible(lot),
      ),
    [state.lots, id],
  );
  const covers = useMemo(() => diverseLotCovers(lots), [lots]);

  if (!profile) {
    return (
      <>
        <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Voltar"
            className="rounded-full border border-line p-1.5"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <p className="text-[12.5px] font-semibold">Perfil</p>
        </header>
        <main className="scroll-area px-4">
          <p className="mt-6 text-center text-[11.5px] leading-relaxed text-muted">
            Perfil não encontrado. A conta pode ter sido removida ou ainda não sincronizou.
          </p>
          <Link to="/" className="btn-secondary mt-3 w-full">
            Voltar ao feed
          </Link>
        </main>
      </>
    );
  }

  const displayName = profile.farm_name?.trim() || profile.name.trim() || 'Anunciante';
  const badges = professionBadges(profile.professions);

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <p className="text-[12.5px] font-semibold">Perfil de {displayName}</p>
      </header>

      <main className="scroll-area px-4">
        <section className="card mt-3 overflow-hidden">
          <div className="h-24 w-full bg-surface-2">
            {profile.cover_url ? (
              <img
                src={profile.cover_url}
                alt=""
                className="h-full w-full object-cover"
                style={{ objectFit: 'cover' }}
              />
            ) : null}
          </div>
          <div className="px-3 pb-3">
            <div className="flex items-end gap-2.5">
              <div className="relative z-10 -mt-8 shrink-0 overflow-hidden rounded-full border-2 border-app bg-app">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt=""
                    className="h-16 w-16 rounded-full object-cover"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <Avatar name={displayName} size={64} country={profile.country_code} />
                )}
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <p className="truncate text-[14px] font-semibold leading-tight">{displayName}</p>
                <p className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                  <span className="min-w-0 truncate">
                    {profile.handle ? `@${profile.handle}` : profile.name}
                  </span>
                  <span className="shrink-0 rounded border border-line-strong px-1 py-[1px] text-[8px] font-semibold tracking-wide text-ink">
                    {profile.country_code}
                  </span>
                  {profile.city ? (
                    <span className="min-w-0 truncate">
                      {profile.city}/{profile.state}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            {badges.length ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1">
                {badges.map((badge, index) => (
                  <span
                    key={badge.id}
                    className={
                      index === 0
                        ? 'inline-flex rounded-full bg-invert px-2 py-[3px] text-[9px] font-semibold text-ink-invert'
                        : 'inline-flex rounded-full border border-line px-2 py-[3px] text-[9px] font-medium text-muted'
                    }
                  >
                    {badge.short}
                  </span>
                ))}
              </div>
            ) : null}

            {profile.bio ? (
              <p className="mt-2 text-[11px] leading-relaxed text-muted">{profile.bio}</p>
            ) : null}

            {profile.breeds?.length ? (
              <p className="mt-2 flex flex-wrap items-center gap-1 text-[9px] text-faint">
                <span className="font-medium uppercase tracking-wide">Raças</span>
                {profile.breeds.map((breed) => (
                  <span key={breed} className="rounded border border-line px-1.5 py-[1px]">
                    {breed}
                  </span>
                ))}
              </p>
            ) : null}

            {profile.production_cycles?.length ||
            profile.management_types?.length ||
            profile.cattle_breeds?.length ? (
              <div className="mt-2 space-y-1">
                <PublicTagRow label="Ciclos" items={profile.production_cycles} />
                <PublicTagRow label="Manejo" items={profile.management_types} />
                <PublicTagRow label="Rebanho" items={profile.cattle_breeds} />
              </div>
            ) : null}
          </div>
        </section>

        {lots.length ? (
          <section className="mt-3 space-y-3" aria-label="Lotes ativos">
            <p className="text-[9.5px] uppercase tracking-wider text-faint">
              {lots.length} {lots.length === 1 ? 'lote ativo' : 'lotes ativos'}
            </p>
            {lots.map((lot) => (
              <LotCard
                key={lot.id}
                lot={lot}
                location={state.location}
                coverSrc={covers[lot.id]}
                onOpenComments={() => undefined}
              />
            ))}
          </section>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-line px-3 py-3 text-center text-[10.5px] text-muted">
            Este perfil não tem lotes ativos no momento.
          </p>
        )}
      </main>
    </>
  );
}
