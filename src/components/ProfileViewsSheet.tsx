import { Sheet } from './Sheet';
import { Avatar } from './PriceSparkline';
import { formatDateTime, timeAgo } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { decorateProfileViews, totalProfileViews } from '../lib/profileViews';
import { useAppState } from '../hooks/useAppState';

/**
 * "Quem viu meu perfil": resumo das visitas em `profile_views`.
 *
 * Só aparecem linhas do próprio perfil (a RLS de `profile_views` libera apenas
 * `profile_id = auth.uid()`). Sem visitas — ou sem a migration aplicada — o
 * modal mostra um estado vazio honesto, sem inventar números.
 */
export function ProfileViewsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useAppState();
  const now = useNow();
  const entries = decorateProfileViews(state.profileViews, state.profiles);
  const total = totalProfileViews(state.profileViews);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Quem viu meu perfil"
      subtitle={
        total
          ? `${total} ${total === 1 ? 'visita' : 'visitas'} de ${entries.length} ${
              entries.length === 1 ? 'pessoa' : 'pessoas'
            }`
          : 'Visitas contadas uma vez por sessão de cada visitante'
      }
      tall
    >
      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-[10.5px] leading-relaxed text-muted">
          Ninguém visitou seu perfil ainda. Só quem está com a conta autenticada conta visita —
          acesso anônimo não gera número.
        </p>
      ) : (
        <ul className="space-y-2 pb-1">
          {entries.map((entry) => (
            <li
              key={`${entry.profile_id}-${entry.viewer_id}`}
              className="flex items-center gap-2.5 rounded-xl border border-line px-2.5 py-2"
            >
              {entry.viewerAvatar ? (
                <img
                  src={entry.viewerAvatar}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                  style={{ objectFit: 'cover' }}
                />
              ) : (
                <Avatar name={entry.viewerName} size={40} country={entry.viewerCountry} />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold">
                  {entry.viewerName}
                </span>
                <span className="block truncate text-[10px] text-muted">
                  {entry.viewerHandle ? `${entry.viewerHandle} • ` : ''}
                  {formatDateTime(entry.last_viewed_at, entry.viewerCountry ?? 'BR')}
                </span>
                <span className="block text-[9px] text-faint">
                  {timeAgo(entry.last_viewed_at, now)}
                </span>
              </span>
              <span className="shrink-0 rounded-full border border-line px-2 py-[3px] text-[10px] font-semibold">
                {entry.views_count}×
              </span>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

