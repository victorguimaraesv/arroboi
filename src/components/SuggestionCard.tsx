import { Link, useNavigate } from 'react-router-dom';
import type { ProfileSuggestion } from '../types';
import { Avatar } from './PriceSparkline';
import { useToast } from './Toast';
import { connectProfile, startDirectConversation } from '../lib/actions';
import { normalizeHandle } from '../lib/community';
import { SearchIcon, SendIcon, UserIcon } from './Icons';

/**
 * Cartão de sugestão de conexão: avatar/nome/@handle, selo curto do motivo
 * ("Nelore · RIP · MS") e as ações "Conectar" e "Mensagem".
 *
 * "Mensagem" abre a conversa direta com o perfil (sem lote) no chat do app.
 */
export function SuggestionCard({ suggestion }: { suggestion: ProfileSuggestion }) {
  const { profile, reason } = suggestion;
  const toast = useToast();
  const navigate = useNavigate();
  const displayName = profile.farm_name?.trim() || profile.name.trim() || 'Perfil';
  const handle = normalizeHandle(profile.handle);

  const connect = () => {
    const result = connectProfile(profile);
    if (!result.ok) {
      toast.show(result.error ?? 'Não foi possível conectar.');
      return;
    }
    toast.show('Conexão adicionada.');
  };

  const openMessage = () => {
    const conversation = startDirectConversation(profile);
    navigate(`/mensagens/${conversation.id}`);
  };

  return (
    <li className="rounded-xl border border-line p-2">
      <div className="flex items-center gap-2">
        <Link to={`/perfil/${profile.id}`} className="flex min-w-0 flex-1 items-center gap-2">
          <Avatar name={displayName} country={profile.country_code} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-semibold">{displayName}</p>
            <p className="truncate text-[9.5px] text-muted">
              {handle ? `@${handle}` : profile.name}
              {profile.city ? ` • ${profile.city}/${profile.state}` : ''}
            </p>
          </div>
        </Link>
      </div>

      <div className="mt-1.5 flex items-center gap-1.5">
        {reason ? (
          <span
            className="min-w-0 flex-1 truncate rounded-full border border-line px-2 py-[3px] text-[9px] font-medium text-muted"
            title="Motivo da sugestão"
          >
            {reason}
          </span>
        ) : (
          <span className="flex-1" />
        )}
        <button
          type="button"
          onClick={connect}
          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-line-strong px-2 text-[9.5px] font-semibold"
        >
          <UserIcon size={11} /> Conectar
        </button>
        <button
          type="button"
          onClick={openMessage}
          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-invert px-2 text-[9.5px] font-semibold text-ink-invert"
        >
          <SendIcon size={11} /> Mensagem
        </button>
      </div>
    </li>
  );
}

/** Vazio honesto: diz o que fazer para receber sugestões. */
export function SuggestionEmpty({ hasTags }: { hasTags: boolean }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-3 py-2 text-[10px] leading-relaxed text-muted">
      {hasTags ? (
        'Nenhuma sugestão nova agora. Perfis com raça, manejo, ciclo ou praça parecidos aparecem aqui.'
      ) : (
        <>
          <span className="flex items-center gap-1 font-medium text-ink">
            <SearchIcon size={11} /> Monte seu perfil de produtor
          </span>
          Escolha ciclos de produção, manejo e raças em “Conta e perfil” para ver sugestões de
          conexão com motivo (ex.: Nelore · RIP · MS).
        </>
      )}
    </p>
  );
}
