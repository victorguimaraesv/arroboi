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
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_PRICE_HISTORY,
  SEED_PROFILES,
} from '../data/seed';
import { DEFAULT_LOCATION } from './geo';
import { authUid, isSupabaseConfigured, supabase } from './supabase';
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
  priceUnit: 'cabeca' | 'arroba' | 'dose' | 'partida';
  countryCode: CountryCode;
  state: string;
  city: string;
  farmName: string;
  whatsapp: string;
  sourceType: SourceType;
  mediaUrl: string;
  videoUrl?: string;
  healthNotes: string;
  geneticType?: 'touro' | 'matriz' | 'semen';
  registration?: string;
  reproductiveStatus?: 'vazia' | 'prenhe' | 'parida';
  dgNote?: string;
  semenBull?: string;
  semenType?: 'convencional' | 'sexado';
  semenDoses?: number;
  semenShipping?: boolean;
  liveUrl?: string;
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
  authUserId: string | null;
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
    ingestionRuns: [],
    leads: [],
    location: DEFAULT_LOCATION,
    theme: 'dark',
    aiTurns: [],
    remote: isSupabaseConfigured,
    hydrated: false,
    sessionId: uid('sess'),
    authUserId: null,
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
      this.setState({ hydrated: true, remote: false, authUserId: null }, false);
      return;
    }
    const client = supabase;
    try {
      const authId = await authUid();
      const [lotsRes, bannersRes, priceRes, profilesRes, commentsRes] = await Promise.all([
        client
          .from('lots')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(300),
        client.from('ad_banners').select('*').eq('is_active', true),
        client.from('price_history').select('*').limit(500),
        client.from('profiles').select('*').limit(200),
        client.from('lot_comments').select('*').eq('is_hidden', false).limit(500),
      ]);
      if (lotsRes.error) throw lotsRes.error;

      const remoteLots = ((lotsRes.data as unknown as Lot[] | null) ?? []).map((row) =>
        mapRemoteLot(row as unknown as Record<string, unknown>),
      );
      const remoteIds = new Set(remoteLots.map((lot) => lot.id));
      const localUserLots = this.state.lots.filter(
        (lot) => lot.origin === 'usuario' && !remoteIds.has(lot.id),
      );

      const remoteProfiles = (profilesRes.data as unknown as Profile[] | null) ?? [];
      let me = this.state.me;
      if (authId) {
        const remoteMe = remoteProfiles.find((profile) => profile.id === authId);
        if (remoteMe) {
          me = remoteMe;
        } else {
          me = { ...this.state.me, id: authId };
          void client
            .from('profiles')
            .upsert(profileToRow(me), { onConflict: 'id' })
            .then(
              () => undefined,
              () => undefined,
            );
          remoteProfiles.push(me);
        }
      }
      const profiles = [me, ...remoteProfiles.filter((profile) => profile.id !== me.id)];

      const remoteComments = (commentsRes.data as unknown as LotComment[] | null) ?? [];
      const groupedComments = remoteComments.reduce<Record<string, LotComment[]>>(
        (acc, comment) => {
          acc[comment.lot_id] = [...(acc[comment.lot_id] ?? []), comment];
          return acc;
        },
        {},
      );

      let liked: Record<string, boolean> = {};
      let conversations: Conversation[] = [];
      let groupedMessages: Record<string, Message[]> = {};
      let convsOk = true;
      let messagesOk = true;
      let alerts = this.state.alerts;
      let notifications = this.state.notifications;

      if (authId) {
        const [likesRes, convsRes, alertsRes, notificationsRes] = await Promise.all([
          client.from('lot_likes').select('lot_id').eq('profile_id', authId),
          client
            .from('conversations')
            .select('*')
            .or(`buyer_id.eq.${authId},participant_id.eq.${authId}`)
            .order('last_message_at', { ascending: false })
            .limit(100),
          client
            .from('alerts')
            .select('*')
            .eq('profile_id', authId)
            .order('created_at', { ascending: false })
            .limit(100),
          client
            .from('notifications')
            .select('*')
            .eq('profile_id', authId)
            .order('created_at', { ascending: false })
            .limit(100),
        ]);
        if (!alertsRes.error) {
          alerts = (alertsRes.data as unknown as Alert[] | null) ?? [];
        }
        if (!notificationsRes.error) {
          notifications = (notificationsRes.data as unknown as AppNotification[] | null) ?? [];
        }
        convsOk = !convsRes.error;
        liked = ((likesRes.data as { lot_id?: string }[] | null) ?? []).reduce<
          Record<string, boolean>
        >((acc, row) => {
          if (row.lot_id) acc[row.lot_id] = true;
          return acc;
        }, {});

        const convRows = (convsRes.data as unknown as Record<string, unknown>[] | null) ?? [];
        conversations = convRows.map((row) => {
          const lot = [...remoteLots, ...localUserLots].find((item) => item.id === row.lot_id);
          return {
            id: String(row.id),
            lot_id: String(row.lot_id),
            lot_title: lot?.title ?? 'Lote',
            lot_media: lot?.media_urls?.[0] ?? '/media/fallback-gado.webp',
            participant_id: String(row.participant_id ?? 'p_anunciante'),
            participant_name: String(row.participant_name ?? 'Anunciante'),
            participant_country: (row.participant_country as CountryCode) ?? 'BR',
            last_message: String(row.last_message ?? ''),
            last_message_at: String(row.last_message_at ?? new Date().toISOString()),
            unread: Number(row.unread ?? 0),
            blocked: Boolean(row.blocked),
            reported: Boolean(row.reported),
            buyer_id: row.buyer_id ? String(row.buyer_id) : undefined,
          };
        });

        if (conversations.length) {
          const msgsRes = await client
            .from('messages')
            .select('*')
            .in(
              'conversation_id',
              conversations.map((conversation) => conversation.id),
            )
            .order('created_at', { ascending: true })
            .limit(1000);
          messagesOk = !msgsRes.error;
          const remoteMessages = (msgsRes.data as unknown as Message[] | null) ?? [];
          groupedMessages = remoteMessages.reduce<Record<string, Message[]>>((acc, message) => {
            acc[message.conversation_id] = [...(acc[message.conversation_id] ?? []), message];
            return acc;
          }, {});
        }
      }

      this.setState(
        {
          lots: [...localUserLots, ...remoteLots],
          profiles,
          me,
          liked,
          comments: groupedComments,
          alerts,
          notifications,
          conversations: convsOk ? conversations : this.state.conversations,
          messages: messagesOk ? groupedMessages : this.state.messages,
          banners: bannersRes.error
            ? this.state.banners
            : ((bannersRes.data as unknown as AdBanner[] | null) ?? []),
          priceHistory: priceRes.error
            ? this.state.priceHistory
            : ((priceRes.data as unknown as PricePoint[] | null) ?? []),
          hydrated: true,
          remote: true,
          authUserId: authId,
        },
        false,
      );
      this.startRealtime();
    } catch {
      this.setState({ hydrated: true, remote: false, authUserId: null }, false);
    }
  }

  async loadIngestionRuns(): Promise<void> {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('ingestion_runs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(20);
    this.setState(
      {
        ingestionRuns: error ? [] : ((data as unknown as IngestionRun[] | null) ?? []),
      },
      false,
    );
  }

  private realtimeStarted = false;

  private startRealtime(): void {
    if (!supabase || this.realtimeStarted) return;
    this.realtimeStarted = true;
    const client = supabase;
    client
      .channel('arroboi-live-lots')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lots' },
        () => void this.refreshLots(),
      )
      .subscribe();
    client
      .channel('arroboi-live-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const row = payload.new as Message;
          if (!row?.conversation_id) return;
          if (
            !this.state.conversations.some(
              (conversation) => conversation.id === row.conversation_id,
            )
          ) {
            return;
          }
          const current = this.state.messages[row.conversation_id] ?? [];
          if (current.some((message) => message.id === row.id)) return;
          const mine = row.sender_id === this.state.me.id;
          this.setState(
            {
              messages: {
                ...this.state.messages,
                [row.conversation_id]: [...current, row],
              },
              conversations: this.state.conversations.map((conversation) =>
                conversation.id === row.conversation_id
                  ? {
                      ...conversation,
                      last_message: row.body,
                      last_message_at: row.created_at,
                      unread: mine ? conversation.unread : conversation.unread + 1,
                    }
                  : conversation,
              ),
            },
            false,
          );
        },
      )
      .subscribe();
  }

  private async refreshLots(): Promise<void> {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('lots')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(300);
    if (error || !data) return;
    const remoteLots = (data as unknown as Lot[]).map((row) =>
      mapRemoteLot(row as unknown as Record<string, unknown>),
    );
    const remoteIds = new Set(remoteLots.map((lot) => lot.id));
    const localUserLots = this.state.lots.filter(
      (lot) => lot.origin === 'usuario' && !remoteIds.has(lot.id),
    );
    this.setState({ lots: [...localUserLots, ...remoteLots] }, false);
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

function profileToRow(profile: Profile): Record<string, unknown> {
  return {
    id: profile.id,
    name: profile.name,
    type: profile.type,
    country_code: profile.country_code,
    state: profile.state,
    city: profile.city,
    farm_name: profile.farm_name,
    whatsapp: profile.whatsapp,
    bio: profile.bio,
  };
}

export const store = new ArroboiStore();
