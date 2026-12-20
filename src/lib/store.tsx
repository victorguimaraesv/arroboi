import type {
  AdBanner,
  Alert,
  AppNotification,
  Conversation,
  CountryCode,
  IngestionRun,
  LeadEvent,
  LocationFilter,
  Lot,
  LotCategory,
  LotComment,
  Message,
  PricePoint,
  Profile,
  SourceType,
} from '../types';
import { SEED_LOTS } from '../data/lots';
import {
  ME_PROFILE,
  SEED_ALERTS,
  SEED_BANNERS,
  SEED_COMMENTS,
  SEED_CONVERSATIONS,
  SEED_INGESTION_RUNS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_PRICE_HISTORY,
  SEED_PROFILES,
} from '../data/seed';
import { DEFAULT_LOCATION } from './geo';
import { ensureAnonSession, isSupabaseConfigured, supabase } from './supabase';
import type { AiTurn } from './ai';

const STORAGE_KEY = 'arroboi.state.v1';

export type ThemeMode = 'dark' | 'light';

export interface NewLotInput {
  title: string;
  description: string;
  category: LotCategory;
  categoryLabel: string;
  breed: string;
  sex: 'macho' | 'femea' | 'misto';
  quantity: number;
  avgWeightKg: number;
  ageMonths: number;
  price: number;
  currency: 'BRL' | 'USD' | 'PYG';
  priceUnit: 'cabeca' | 'arroba';
  countryCode: CountryCode;
  state: string;
  city: string;
  farmName: string;
  whatsapp: string;
  sourceType: SourceType;
  mediaUrl: string;
  videoUrl?: string;
  healthNotes: string;
}

export interface AppState {
  lots: Lot[];
  profiles: Profile[];
  me: Profile;
  liked: Record<string, boolean>;
  comments: Record<string, LotComment[]>;
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  banners: AdBanner[];
  priceHistory: PricePoint[];
  alerts: Alert[];
  notifications: AppNotification[];
  ingestionRuns: IngestionRun[];
  leads: LeadEvent[];
  location: LocationFilter;
  theme: ThemeMode;
  aiTurns: AiTurn[];
  remote: boolean;
  hydrated: boolean;
  sessionId: string;
}

export interface Persisted {
  userLots: Lot[];
  profiles: Profile[];
  me: Profile;
  liked: Record<string, boolean>;
  comments: Record<string, LotComment[]>;
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  alerts: Alert[];
  notifications: AppNotification[];
  leads: LeadEvent[];
  location: LocationFilter;
  theme: ThemeMode;
  aiTurns: AiTurn[];
  sessionId: string;
}

const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function baseState(): AppState {
  return {
    lots: SEED_LOTS,
    profiles: SEED_PROFILES,
    me: ME_PROFILE,
    liked: {},
    comments: SEED_COMMENTS.reduce<Record<string, LotComment[]>>((acc, comment) => {
      acc[comment.lot_id] = [...(acc[comment.lot_id] ?? []), comment];
      return acc;
    }, {}),
    conversations: SEED_CONVERSATIONS,
    messages: SEED_MESSAGES,
    banners: SEED_BANNERS,
    priceHistory: SEED_PRICE_HISTORY,
    alerts: SEED_ALERTS,
    notifications: SEED_NOTIFICATIONS,
    ingestionRuns: SEED_INGESTION_RUNS,
    leads: [],
    location: DEFAULT_LOCATION,
    theme: 'dark',
    aiTurns: [],
    remote: isSupabaseConfigured,
    hydrated: false,
    sessionId: uid('sess'),
  };
}

function loadPersisted(): Partial<Persisted> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Persisted>;
  } catch {
    return {};
  }
}

class ArroboiStore {
  state: AppState;
  private listeners = new Set<() => void>();
  private persistTimer: number | undefined;

  constructor() {
    const persisted = loadPersisted();
    const base = baseState();
    const userLots = persisted.userLots ?? [];
    this.state = {
      ...base,
      me: persisted.me ?? base.me,
      profiles: persisted.profiles ?? base.profiles,
      liked: persisted.liked ?? {},
      comments: { ...base.comments, ...(persisted.comments ?? {}) },
      conversations: persisted.conversations ?? base.conversations,
      messages: { ...base.messages, ...(persisted.messages ?? {}) },
      alerts: persisted.alerts ?? base.alerts,
      notifications: persisted.notifications ?? base.notifications,
      leads: persisted.leads ?? [],
      location: persisted.location ?? base.location,
      theme: persisted.theme ?? base.theme,
      aiTurns: persisted.aiTurns ?? [],
      sessionId: persisted.sessionId ?? base.sessionId,
      lots: [...userLots, ...base.lots],
    };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.state;

  private emit() {
    this.listeners.forEach((listener) => listener());
  }

  setState(patch: Partial<AppState>, persist = true) {
    this.state = { ...this.state, ...patch };
    if (persist) this.schedulePersist();
    this.emit();
  }

  private schedulePersist() {
    if (typeof window === 'undefined') return;
    window.clearTimeout(this.persistTimer);
    this.persistTimer = window.setTimeout(() => this.persistNow(), 220);
  }

  private persistNow() {
    if (typeof window === 'undefined') return;
    const s = this.state;
    const payload: Persisted = {
      userLots: s.lots.filter((lot) => lot.origin === 'usuario'),
      profiles: s.profiles,
      me: s.me,
      liked: s.liked,
      comments: s.comments,
      conversations: s.conversations,
      messages: s.messages,
      alerts: s.alerts,
      notifications: s.notifications,
      leads: s.leads,
      location: s.location,
      theme: s.theme,
      aiTurns: s.aiTurns.slice(-30),
      sessionId: s.sessionId,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* quota cheia: mantém em memória */
    }
  }

  async hydrate(): Promise<void> {
    if (!supabase) {
      this.setState({ hydrated: true }, false);
      return;
    }
    try {
      await ensureAnonSession();
      const [lotsRes, bannersRes, priceRes, runsRes, profilesRes, commentsRes, likesRes, convsRes, msgsRes] =
        await Promise.all([
          supabase.from('lots').select('*').eq('is_active', true).limit(200),
          supabase.from('ad_banners').select('*').eq('is_active', true),
          supabase.from('price_history').select('*').limit(500),
          supabase
            .from('ingestion_runs')
            .select('*')
            .order('started_at', { ascending: false })
            .limit(20),
          supabase.from('profiles').select('*').limit(100),
          supabase.from('lot_comments').select('*').limit(500),
          supabase.from('lot_likes').select('lot_id, session_id').limit(500),
          supabase.from('conversations').select('*').limit(50),
          supabase.from('messages').select('*').limit(500),
        ]);

      const remoteLots = (lotsRes.data as unknown as Lot[] | null) ?? [];
      const lots = remoteLots.length
        ? remoteLots.map((row) => mapRemoteLot(row as unknown as Record<string, unknown>))
        : this.state.lots;

      const remoteComments = (commentsRes.data as unknown as LotComment[] | null) ?? [];
      const groupedComments = remoteComments.reduce<Record<string, LotComment[]>>(
        (acc, comment) => {
          acc[comment.lot_id] = [...(acc[comment.lot_id] ?? []), comment];
          return acc;
        },
        {},
      );

      const remoteConversations = (convsRes.data as unknown as Record<string, unknown>[] | null) ?? [];
      const conversations: Conversation[] = remoteConversations.map((row) => {
        const lot = lots.find((item) => item.id === row.lot_id);
        return {
          id: String(row.id),
          lot_id: String(row.lot_id),
          lot_title: lot?.title ?? 'Lote',
          lot_media: lot?.media_urls?.[0] ?? '/media/fallback-gado.webp',
          participant_id: String(row.participant_id ?? 'p_anunciante'),
          participant_name: String(row.participant_name ?? 'Anunciante'),
          participant_country: (row.participant_country as 'BR' | 'PY') ?? 'BR',
          last_message: String(row.last_message ?? ''),
          last_message_at: String(row.last_message_at ?? new Date().toISOString()),
          unread: Number(row.unread ?? 0),
          blocked: Boolean(row.blocked),
          reported: Boolean(row.reported),
        };
      });

      const remoteMessages = (msgsRes.data as unknown as Message[] | null) ?? [];
      const groupedMessages = remoteMessages.reduce<Record<string, Message[]>>(
        (acc, message) => {
          acc[message.conversation_id] = [...(acc[message.conversation_id] ?? []), message];
          return acc;
        },
        {},
      );

      const liked = ((likesRes.data as { lot_id: string }[] | null) ?? []).reduce<
        Record<string, boolean>
      >((acc, row) => {
        if (row.lot_id) acc[row.lot_id] = true;
        return acc;
      }, {});

      this.setState(
        {
          lots,
          banners: (bannersRes.data as unknown as AdBanner[] | null)?.length
            ? (bannersRes.data as unknown as AdBanner[])
            : this.state.banners,
          priceHistory: (priceRes.data as unknown as PricePoint[] | null)?.length
            ? (priceRes.data as unknown as PricePoint[])
            : this.state.priceHistory,
          ingestionRuns: (runsRes.data as unknown as IngestionRun[] | null)?.length
            ? (runsRes.data as unknown as IngestionRun[])
            : this.state.ingestionRuns,
          profiles: (profilesRes.data as unknown as Profile[] | null)?.length
            ? (profilesRes.data as unknown as Profile[])
            : this.state.profiles,
          comments: Object.keys(groupedComments).length ? groupedComments : this.state.comments,
          liked: Object.keys(liked).length ? liked : this.state.liked,
          conversations: conversations.length ? conversations : this.state.conversations,
          messages: Object.keys(groupedMessages).length ? groupedMessages : this.state.messages,
          hydrated: true,
          remote: true,
        },
        false,
      );
    } catch {
      this.setState({ hydrated: true, remote: false }, false);
    }
  }
}

function mapRemoteLot(row: Record<string, unknown>): Lot {
  const r = row as unknown as Lot;
  return {
    ...r,
    media_urls: r.media_urls?.length ? r.media_urls : ['/media/fallback-gado.webp'],
    owner_name: r.owner_name ?? r.farm_name ?? 'Anunciante Arroboi',
  };
}

export const store = new ArroboiStore();
