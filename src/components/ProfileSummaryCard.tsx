import { Link } from 'react-router-dom';
import { Avatar } from './PriceSparkline';
import { useAppState } from '../hooks/useAppState';
import { myConnections, myGroups } from '../lib/actions';
import { professionBadges } from '../data/professions';

/**
 * Card de perfil no topo do "Mais" (formato rede social, P/B): capa opcional
 * (a mesma imagem já enquadrada no `ImageCropSheet`), avatar, nome/fazenda,
 * @usuario, badge de atuação, contadores rápidos e atalhos Editar/Ver perfil.
 * Perfil vazio mostra rótulos neutros — nunca dados de exemplo.
 */
export function ProfileSummaryCard() {
  const state = useAppState();
  const me = state.me;

  const displayName = me.farm_name?.trim() || me.name.trim() || 'Seu perfil';
  const handle = me.handle?.trim() ? `@${me.handle.trim()}` : 'Defina seu @usuario';
  const place = me.city ? `${me.city}/${me.state} • ${me.country_code}` : 'Defina sua praça';
  const badges = professionBadges(me.professions);
  const posts = state.posts.filter((post) => post.author_profile_id === me.id).length;
  const lots = state.lots.filter((lot) => lot.origin === 'usuario').length;
  const connections = myConnections().length;
  const groups = myGroups().length;

  const counters = [
    { label: 'Anúncios', value: lots + posts, to: '/perfil#publicacoes' },
    { label: 'Conexões', value: connections, to: '/perfil' },
    { label: 'Grupos', value: groups, to: '/grupos' },
    { label: 'Salvos', value: state.lots.filter((lot) => state.liked[lot.id]).length, to: '/salvos' },
  ];

  return (
    <section className="card mt-3 overflow-hidden" aria-label="Seu perfil">
      <div className="relative h-20 w-full bg-surface-2">
        {me.cover_url ? (
          <img src={me.cover_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <Link
            to="/perfil"
            className="flex h-full w-full items-center justify-center text-[9.5px] text-faint"
          >
            Adicionar capa (opcional)
          </Link>
        )}
      </div>

      <div className="px-3 pb-3">
        <div className="flex items-end gap-2">
          <div className="-mt-6 shrink-0 rounded-full border-2 border-app bg-app">
            {me.avatar_url ? (
              <img
                src={me.avatar_url}
                alt="Foto de perfil"
                className="h-[52px] w-[52px] rounded-full object-cover"
              />
            ) : (
              <Avatar name={displayName} country={me.country_code} size={52} />
            )}
          </div>
          <div className="min-w-0 flex-1 pb-0.5">
            <p className="truncate text-[13.5px] font-semibold leading-tight">{displayName}</p>
            <p className="truncate text-[10px] text-muted">
              {handle} • {place}
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1">
          {badges.length ? (
            badges.map((badge, index) => (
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
            ))
          ) : (
            <span className="text-[9.5px] text-faint">Defina sua atuação no perfil.</span>
          )}
        </div>

        <ul className="mt-2.5 grid grid-cols-4 divide-x divide-line rounded-xl border border-line">
          {counters.map((counter) => (
            <li key={counter.label}>
              <Link to={counter.to} className="block px-1 py-2 text-center">
                <span className="block text-[13px] font-semibold leading-tight">
                  {counter.value}
                </span>
                <span className="block text-[8.5px] text-muted">{counter.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Link to="/perfil" className="btn-primary text-[11px]">
            Editar
          </Link>
          <Link to="/perfil#publicacoes" className="btn-secondary text-[11px]">
            Ver perfil
          </Link>
        </div>
      </div>
    </section>
  );
}
