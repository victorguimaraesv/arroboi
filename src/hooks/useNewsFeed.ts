import { useCallback, useEffect, useState } from 'react';
import {
  fetchLiveNews,
  initialSnapshot,
  snapshotFromLive,
  type NewsFeedSnapshot,
} from '../lib/newsFeed';

/**
 * Notícias da pecuária: curadoria verificada + leitura ao vivo (`/api/news`).
 *
 * Cache em memória do módulo para não repetir a chamada a cada troca de tela;
 * `refresh()` força nova tentativa (botão “Atualizar”).
 */
let cache: NewsFeedSnapshot | null = null;
let inflight: Promise<NewsFeedSnapshot> | null = null;

async function loadNews(force = false): Promise<NewsFeedSnapshot> {
  if (cache && !force) return cache;
  if (inflight && !force) return inflight;
  inflight = (async () => {
    try {
      const payload = await fetchLiveNews();
      const snapshot = snapshotFromLive(payload);
      cache = snapshot;
      return snapshot;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const snapshot = snapshotFromLive(null, message);
      cache = snapshot;
      return snapshot;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function useNewsFeed() {
  const [snapshot, setSnapshot] = useState<NewsFeedSnapshot>(() => cache ?? initialSnapshot());

  useEffect(() => {
    let alive = true;
    if (cache) {
      setSnapshot(cache);
      return () => {
        alive = false;
      };
    }
    void loadNews().then((next) => {
      if (alive) setSnapshot(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  const refresh = useCallback(() => {
    setSnapshot((current) => ({ ...current, status: 'loading', error: null }));
    void loadNews(true).then(setSnapshot);
  }, []);

  return { ...snapshot, refresh };
}
