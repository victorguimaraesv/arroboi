import type { CountryCode, NewsItem, NewsTheme } from '../types';
import { NEWS, NEWS_CURATED_AT } from '../data/news';
import { NEWS_CREDIT, NEWS_SOURCE_BY_ID } from '../data/newsSources';

/** Endpoint da leitura ao vivo (Cloudflare Pages Function em `functions/api/news.js`). */
export const NEWS_API = '/api/news';
const FETCH_TIMEOUT_MS = 9000;

const THEMES: NewsTheme[] = [
  'mercado',
  'genetica',
  'sanidade',
  'leiloes',
  'pracas',
  'clima',
  'manejo',
  'leite',
  'tecnologia',
];

export interface NewsFailure {
  source_id: string;
  badge?: string;
  error: string;
}

export interface LiveNewsPayload {
  ok: boolean;
  fetched_at: string;
  items: NewsItem[];
  failures: NewsFailure[];
}

export type NewsFeedStatus = 'loading' | 'live' | 'fallback' | 'empty';

export interface NewsFeedSnapshot {
  /** Lista final exibida: ao vivo (mais recentes) + curadoria verificada. */
  items: NewsItem[];
  curated: NewsItem[];
  live: NewsItem[];
  status: NewsFeedStatus;
  failures: NewsFailure[];
  checked_at: string | null;
  error: string | null;
}

function asTheme(value: unknown): NewsTheme {
  return THEMES.includes(value as NewsTheme) ? (value as NewsTheme) : 'mercado';
}

function normalizeUrl(value: unknown): string | null {
  const text = String(value ?? '').trim();
  return /^https?:\/\//i.test(text) ? text : null;
}

function normalizeLiveItem(raw: unknown): NewsItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const title = String(row.title ?? '').trim();
  const summary = String(row.summary ?? '').trim();
  const url = normalizeUrl(row.source_url);
  const published = Date.parse(String(row.published_at ?? ''));
  if (!title || !summary || !url || !Number.isFinite(published)) return null;
  const sourceId = String(row.source_id ?? '');
  const source = NEWS_SOURCE_BY_ID[sourceId];
  const country: CountryCode =
    row.country_code === 'PY' || source?.country === 'PY' ? 'PY' : 'BR';
  return {
    id: String(row.id ?? `live-${sourceId}-${title.slice(0, 24)}`),
    slug: String(row.slug ?? title).trim() || title,
    title,
    summary,
    theme: asTheme(row.theme),
    country_code: country,
    source_id: sourceId || undefined,
    source_badge: String(row.source_badge ?? source?.badge ?? 'Portal'),
    source_name: String(row.source_name ?? source?.name ?? source?.badge ?? 'Portal'),
    source_url: url,
    published_at: new Date(published).toISOString(),
    reading_minutes: Number(row.reading_minutes) > 0 ? Number(row.reading_minutes) : 1,
    credit: String(row.credit ?? '').trim() || NEWS_CREDIT,
    live: true,
  };
}

/** Busca o feed ao vivo. Erro/timeout/JSON inválido viram exceção (sem dados fake). */
export async function fetchLiveNews(signal?: AbortSignal): Promise<LiveNewsPayload> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  try {
    const response = await fetch(NEWS_API, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as Record<string, unknown>;
    const items = Array.isArray(data.items)
      ? data.items.map(normalizeLiveItem).filter((item): item is NewsItem => Boolean(item))
      : [];
    const failures = Array.isArray(data.failures) ? (data.failures as NewsFailure[]) : [];
    return {
      ok: Boolean(data.ok),
      fetched_at: String(data.fetched_at ?? new Date().toISOString()),
      items,
      failures,
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function dedupeKey(item: NewsItem): string {
  const url = String(item.source_url ?? '')
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');
  return url || item.id;
}

function titleKey(item: NewsItem): string {
  return item.title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 70);
}

/** Junta leitura ao vivo + curadoria, sem repetir matéria, do mais novo ao mais antigo. */
export function mergeNews(live: NewsItem[], curated: NewsItem[] = NEWS): NewsItem[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: NewsItem[] = [];
  for (const item of [...live, ...curated]) {
    const urlKey = dedupeKey(item);
    const tKey = titleKey(item);
    if (seenUrls.has(urlKey) || seenTitles.has(tKey)) continue;
    seenUrls.add(urlKey);
    seenTitles.add(tKey);
    merged.push({ ...item, credit: item.credit ?? NEWS_CREDIT });
  }
  return merged.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
}

export function snapshotFromLive(payload: LiveNewsPayload | null, error: string | null = null): NewsFeedSnapshot {
  const live = payload?.items ?? [];
  const items = mergeNews(live, NEWS);
  const status: NewsFeedStatus = live.length
    ? 'live'
    : items.length
      ? 'fallback'
      : 'empty';
  return {
    items,
    curated: NEWS,
    live,
    status,
    failures: payload?.failures ?? [],
    checked_at: payload?.fetched_at ?? null,
    error,
  };
}

export function initialSnapshot(): NewsFeedSnapshot {
  return {
    items: mergeNews([], NEWS),
    curated: NEWS,
    live: [],
    status: 'loading',
    failures: [],
    checked_at: null,
    error: null,
  };
}

export const NEWS_CURATED_AT_ISO = NEWS_CURATED_AT;
