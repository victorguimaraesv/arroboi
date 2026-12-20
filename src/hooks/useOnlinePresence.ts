import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { store } from '../lib/store';

/**
 * Contagem de pessoas online via Supabase Realtime Presence.
 * Sem Supabase conectado retornamos `null` — a UI mostra "Modo demo"
 * em vez de inventar um número de produção.
 */
export function useOnlinePresence() {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setOnlineCount(null);
      setConnected(false);
      return;
    }

    const client = supabase;
    const key = store.state.sessionId;
    const channel = client.channel('arroboi-online', {
      config: { presence: { key } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setOnlineCount(Object.keys(state).length);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true);
          void channel.track({
            session_id: key,
            joined_at: new Date().toISOString(),
            country: store.state.location.country,
          });
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnected(false);
          setOnlineCount(null);
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  return { onlineCount, connected, mode: connected ? ('realtime' as const) : ('demo' as const) };
}
