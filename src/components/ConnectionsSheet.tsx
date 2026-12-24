import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Profile } from '../types';
import { Sheet } from './Sheet';
import { Avatar } from './PriceSparkline';
import { SuggestionList } from './SuggestionList';
import { connectByHandle, disconnectProfile } from '../lib/actions';
import { formatWhatsApp } from '../lib/whatsapp';
import { normalizeHandle } from '../lib/community';
import { SearchIcon, WhatsAppIcon, XIcon } from './Icons';

/**
 * Conexões (amigos) do perfil: busca, adicionar por @handle, remover e atalhos.
 * O WhatsApp aparece só como botão (nunca os dígitos soltos na tela).
 * As sugestões de conexão vêm do `SuggestionList` (motivo + Conectar + Mensagem).
 */
export function ConnectionsSheet({
  open,
  onClose,
  connected,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  connected: Profile[];
  onToast: (message: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [handle, setHandle] = useState('');
  const [error, setError] = useState('');

  const term = query.trim().toLowerCase();
  const filteredConnections = useMemo(
    () =>
      connected.filter((profile) =>
        `${profile.name} ${profile.handle ?? ''} ${profile.city} ${profile.state}`
          .toLowerCase()
          .includes(term),
      ),
    [connected, term],
  );

  const add = (value: string) => {
    const result = connectByHandle(value);
    if (!result.ok) {
      setError(result.error ?? 'Não foi possível conectar.');
      return;
    }
    setError('');
    setHandle('');
    onToast('Conexão adicionada.');
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Conexões"
      subtitle={`${connected.length} ${connected.length === 1 ? 'conexão' : 'conexões'} • comunidade gratuita`}
      tall
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-2.5 py-2">
          <SearchIcon size={14} className="text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome, @usuario ou praça"
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-faint"
            aria-label="Buscar conexões"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <input
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            placeholder="@usuario"
            aria-label="Adicionar conexão por @usuario"
            className="field flex-1"
          />
          <button type="button" onClick={() => add(handle)} className="btn-primary min-h-11 px-3 text-[11px]">
            Conectar
          </button>
        </div>
        {error ? <p className="text-[10.5px] text-muted">{error}</p> : null}

        <div>
          <p className="label mb-1">Suas conexões</p>
          {filteredConnections.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-3 py-2 text-[10.5px] text-muted">
              Nenhuma conexão ainda. Adicione pelo @usuario acima.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {filteredConnections.map((profile) => (
                <li key={profile.id} className="flex items-center gap-2 rounded-xl border border-line p-2">
                  <Avatar name={profile.name || profile.handle || 'Perfil'} country={profile.country_code} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-semibold">{profile.name}</p>
                    <p className="truncate text-[9.5px] text-muted">
                      @{normalizeHandle(profile.handle)}
                      {profile.city ? ` • ${profile.city}/${profile.state}` : ''}
                    </p>
                  </div>
                  {profile.whatsapp ? (
                    <a
                      href={`https://wa.me/${profile.whatsapp}?text=${encodeURIComponent('Olá! Vim pelo Arroboi.')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp de ${profile.name}`}
                      title={formatWhatsApp(profile.whatsapp)}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong"
                    >
                      <WhatsAppIcon size={14} />
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      disconnectProfile(profile.id);
                      onToast('Conexão removida.');
                    }}
                    aria-label={`Remover conexão ${profile.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted"
                  >
                    <XIcon size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="label mb-1">Sugestões para você</p>
          <p className="mb-1.5 text-[9.5px] leading-relaxed text-muted">
            Quem tem raça, manejo, ciclo ou praça parecidos com o seu perfil.
          </p>
          <SuggestionList limit={12} query={term} />
        </div>

        <Link
          to="/mensagens"
          onClick={onClose}
          className="block rounded-xl border border-line px-3 py-2 text-center text-[10.5px] font-medium text-muted"
        >
          Ir para mensagens
        </Link>
      </div>
    </Sheet>
  );
}
