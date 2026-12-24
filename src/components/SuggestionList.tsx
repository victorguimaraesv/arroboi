import { useEffect, useMemo, useState } from 'react';
import type { ProfileSuggestion } from '../types';
import { useAppState } from '../hooks/useAppState';
import { fetchSuggestedProfiles } from '../lib/actions';
import { hasSuggestionTags, rankSuggestions } from '../lib/suggestions';
import { SuggestionCard, SuggestionEmpty } from './SuggestionCard';

/**
 * Lista de sugestões de conexão.
 *
 * Mostra na hora o ranqueamento local (tags em comum + sinergia + praça) e, se
 * a RPC `suggest_profiles` responder, troca pela ordem do servidor — que
 * enxerga todos os perfis do banco, não só os carregados no aparelho. Sem
 * Supabase/migration, fica no ranqueamento local sem erro na tela.
 */
export function SuggestionList({
  limit = 6,
  query = '',
  className = '',
}: {
  limit?: number;
  query?: string;
  className?: string;
}) {
  const state = useAppState();
  const connectionIds = useMemo(
    () => state.connections[state.me.id] ?? [],
    [state.connections, state.me.id],
  );
  const meTags = [
    state.me.cattle_breeds?.join(',') ?? '',
    state.me.management_types?.join(',') ?? '',
    state.me.production_cycles?.join(',') ?? '',
  ].join('|');

  const local = useMemo(
    () => rankSuggestions(state.me, state.profiles, connectionIds, limit),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.me, state.profiles, connectionIds, limit, meTags],
  );

  const [remote, setRemote] = useState<ProfileSuggestion[] | null>(null);
  useEffect(() => {
    let alive = true;
    setRemote(null);
    void fetchSuggestedProfiles(limit).then((rows) => {
      if (alive && rows) setRemote(rows);
    });
    return () => {
      alive = false;
    };
    // Recarrega quando o perfil/tags/conexões mudam (ex.: conectou alguém).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, state.profiles.length, connectionIds.length, meTags]);

  const term = query.trim().toLowerCase();
  const items = (remote ?? local).filter(({ profile }) =>
    term
      ? `${profile.name} ${profile.farm_name ?? ''} ${profile.handle ?? ''} ${profile.city} ${
          profile.state
        }`
          .toLowerCase()
          .includes(term)
      : true,
  );

  if (!items.length) {
    if (term) {
      return (
        <p className="rounded-xl border border-dashed border-line px-3 py-2 text-[10px] text-muted">
          Nenhuma sugestão encontrada para “{query.trim()}”.
        </p>
      );
    }
    return <SuggestionEmpty hasTags={hasSuggestionTags(state.me)} />;
  }

  return (
    <ul className={`space-y-1.5 ${className}`}>
      {items.map((suggestion) => (
        <SuggestionCard key={suggestion.profile.id} suggestion={suggestion} />
      ))}
    </ul>
  );
}
