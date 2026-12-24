import type {
  AdBanner,
  Alert,
  AppNotification,
  CommunityGroup,
  Conversation,
  CountryCode,
  GroupMember,
  GroupReply,
  GroupTopic,
  IngestionRun,
  LeadEvent,
  LocationFilter,
  Lot,
  LotCategory,
  LotComment,
  Message,
  PricePoint,
  Profile,
  ProfileView,
  SellerPost,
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
  SEED_POSTS,
  SEED_PRICE_HISTORY,
  SEED_PROFILES,
} from '../data/seed';
import { DEFAULT_LOCATION } from './geo';
import {
  hasIdentity,
  mergeProfiles,
  profileNeedsSync,
  sanitizeLegacyProfile,
  upsertProfileRow,
} from './profile';
import { authIdentity, isSupabaseConfigured, supabase } from './supabase';
import { isLotVisible, parseDate } from './lotStatus';
import { normalizeWhatsApp } from './commercial';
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
  priceOnRequest?: boolean;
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
  auctionHouse?: string;
  lotNumber?: string;
  auctionStatus?: 'live' | 'upcoming' | 'closed';
  eventAt?: string | null;
  expiresAt?: string | null;
}

export interface NewPostInput {
  title: string;
  body: string;
  mediaUrl?: string;
  countryCode: CountryCode;
  state: string;
  city: string;
  farmName?: string;
  whatsapp?: string;
  pinned?: boolean;
}

/** Resultado de uma consulta de hidratação (o que veio e/ou qual foi o erro). */
export interface QueryStatus {
  ok: boolean;
  rows: number;
  /** Mensagem crua do PostgREST (ex.: `permission denied for table lots`). */
  error: string | null;
}

/**
 * Diagnóstico da última hidratação: responde "por que o feed tem (ou não) lotes
 * reais". Vai para o console e para o painel em "Mais" — a causa exata
 * (RLS/GRANT, tabela vazia, rede, variável de ambiente ausente) fica visível
 * em vez de virar um feed silenciosamente vazio.
 */
export interface FeedDiagnostics {
  at: string;
  /** VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY presentes no build. */
  configured: boolean;
  /** Como o app se identificou no Postgres. */
  auth: 'sessao' | 'anonima' | 'nenhuma';
  lots: QueryStatus;
  profiles: QueryStatus;
  comments: QueryStatus;
  prices: QueryStatus;
  banners: QueryStatus;
  runs: QueryStatus;
  /**
   * `remoto` = feed veio do Postgres; `demo` = `public.lots` vazia (consulta OK,
   * 0 linhas) e o feed caiu no catálogo local de demonstração (selo `demo`);
   * `local` = sem Supabase (offline) ou hidratação falhou.
   */
  feedSource: 'remoto' | 'local' | 'demo';
  /** true enquanto o feed exibe o catálogo local de demonstração (SEED_LOTS). */
  demoCatalog: boolean;
  /** Origem do histórico de preços exibido nos gráficos. */
  priceSource: PriceHistorySource;
  /** Resumo legível da causa. Vazio quando está tudo certo e há lotes. */
  message: string;
}

/**
 * De onde vem a série de preços dos gráficos:
 *  - `remoto`: linhas reais de `public.price_history` (Supabase);
 *  - `referencia`: série de demonstração/referência embutida no app
 *    (`SEED_PRICE_HISTORY`) — usada só enquanto a tabela está vazia.
 * A UI precisa rotular os dois casos de forma diferente.
 */
export type PriceHistorySource = 'remoto' | 'referencia';

const okStatus = (rows: number): QueryStatus => ({ ok: true, rows, error: null });
const emptyStatus = (error: string | null = null): QueryStatus => ({
  ok: false,
  rows: 0,
  error,
});

export function emptyDiagnostics(): FeedDiagnostics {
  return {
    at: new Date().toISOString(),
    configured: isSupabaseConfigured,
    auth: 'nenhuma',
    lots: emptyStatus(),
    profiles: emptyStatus(),
    comments: emptyStatus(),
    prices: emptyStatus(),
    banners: emptyStatus(),
    runs: emptyStatus(),
    feedSource: 'local',
    demoCatalog: false,
    priceSource: 'referencia',
    message: '',
  };
}

export interface AppState {
  lots: Lot[];
  posts: SellerPost[];
  profiles: Profile[];
  me: Profile;
  liked: Record<string, boolean>;
  comments: Record<string, LotComment[]>;
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  banners: AdBanner[];
  priceHistory: PricePoint[];
  /** Origem do histórico de preços (real do Postgres vs série de referência). */
  priceSource: PriceHistorySource;
  alerts: Alert[];
  /** Visitas ao meu perfil (`profile_views`): só as linhas onde sou o dono. */
  profileViews: ProfileView[];
  notifications: AppNotification[];
  /** Conexões (amigos) por perfil: `profileId -> [ids conectados]`. */
  connections: Record<string, string[]>;
  /** Comunidade: grupos, membros, tópicos e respostas do fórum. */
  groups: CommunityGroup[];
  groupMembers: GroupMember[];
  groupTopics: GroupTopic[];
  groupReplies: GroupReply[];
  /** ISO: tudo criado até aqui foi limpo pelo usuário (aplicado após hidratação). */
  notificationsClearedAt: string | null;
  /** IDs lidos localmente (re-aplicados depois do merge com o Supabase). */
  notificationsReadIds: string[];
  /** IDs removidos no "Limpar" (não voltam nem com re-seed/merge remoto). */
  notificationsDismissedIds: string[];
  ingestionRuns: IngestionRun[];
  leads: LeadEvent[];
  location: LocationFilter;
  theme: ThemeMode;
  aiTurns: AiTurn[];
  /** Diagnóstico da hidratação (por que o feed tem ou não lotes reais). */
  diagnostics: FeedDiagnostics;
  remote: boolean;
  hydrated: boolean;
  sessionId: string;
  authUserId: string | null;
}

export interface Persisted {
  userLots: Lot[];
  userPosts: SellerPost[];
  profiles: Profile[];
  me: Profile;
  liked: Record<string, boolean>;
  comments: Record<string, LotComment[]>;
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  alerts: Alert[];
  profileViews?: ProfileView[];
  notifications: AppNotification[];
  connections: Record<string, string[]>;
  groups: CommunityGroup[];
  groupMembers: GroupMember[];
  groupTopics: GroupTopic[];
  groupReplies: GroupReply[];
  notificationsClearedAt: string | null;
  notificationsReadIds: string[];
  notificationsDismissedIds: string[];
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
    // Com Supabase configurado o feed começa vazio e é preenchido pelo hydrate.
    // Se `public.lots` estiver vazia (consulta OK, 0 linhas), o hydrate ativa o
    // catálogo de demonstração com selo `demo` + aviso explícito (nunca se passa
    // por anúncio real). Sem Supabase (offline) ele já é o catálogo do app.
    lots: isSupabaseConfigured ? [] : SEED_LOTS,
    posts: SEED_POSTS,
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
    priceSource: 'referencia',
    alerts: SEED_ALERTS,
    profileViews: [],
    notifications: SEED_NOTIFICATIONS,
    connections: {},
    groups: [],
    groupMembers: [],
    groupTopics: [],
    groupReplies: [],
    notificationsClearedAt: null,
    notificationsReadIds: [],
    notificationsDismissedIds: [],
    ingestionRuns: [],
    leads: [],
    location: DEFAULT_LOCATION,
    theme: 'light',
    aiTurns: [],
    diagnostics: emptyDiagnostics(),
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
/**
 * Aplica "limpar"/"lido" do usuário **depois** de qualquer merge (localStorage,
 * seed ou Supabase). Sem isso o item limpo voltava no próximo hydrate/re-seed.
 */
export function applyNotificationState(
  notifications: AppNotification[],
  marks: Pick<
    AppState,
    'notificationsClearedAt' | 'notificationsReadIds' | 'notificationsDismissedIds'
  >,
): AppNotification[] {
  const clearedAt = marks.notificationsClearedAt
    ? Date.parse(marks.notificationsClearedAt)
    : Number.NaN;
  const dismissed = new Set(marks.notificationsDismissedIds);
  const read = new Set(marks.notificationsReadIds);
  return notifications
    .filter((notification) => {
      if (dismissed.has(notification.id)) return false;
      if (!Number.isNaN(clearedAt)) {
        const created = Date.parse(notification.created_at);
        if (!Number.isNaN(created) && created <= clearedAt) return false;
      }
      return true;
    })
    .map((notification) => (read.has(notification.id) ? { ...notification, read: true } : notification))
    .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));
}



class ArroboiStore {
  state: AppState;
  private listeners = new Set<() => void>();
  private persistTimer: number | undefined;

  constructor() {
    const persisted = loadPersisted();
    const base = baseState();
    const userLots = persisted.userLots ?? [];
    const userPosts = persisted.userPosts ?? [];
    // Quem usou as primeiras versões tem a identidade de demo gravada no
    // localStorage ("Fazenda Demo", "conta demo") — limpa já na abertura.
    const me = sanitizeLegacyProfile(persisted.me ?? base.me);
    const storedProfiles = persisted.profiles ?? base.profiles;
    this.state = {
      ...base,
      me,
      profiles: storedProfiles.map((profile) => (profile.id === me.id ? me : profile)),
      liked: persisted.liked ?? {},
      comments: { ...base.comments, ...(persisted.comments ?? {}) },
      conversations: persisted.conversations ?? base.conversations,
      messages: { ...base.messages, ...(persisted.messages ?? {}) },
      alerts: persisted.alerts ?? base.alerts,
      profileViews: persisted.profileViews ?? [],
      notifications: applyNotificationState(persisted.notifications ?? base.notifications, {
        notificationsClearedAt: persisted.notificationsClearedAt ?? null,
        notificationsReadIds: persisted.notificationsReadIds ?? [],
        notificationsDismissedIds: persisted.notificationsDismissedIds ?? [],
      }),
      connections: persisted.connections ?? {},
      groups: persisted.groups ?? [],
      groupMembers: persisted.groupMembers ?? [],
      groupTopics: persisted.groupTopics ?? [],
      groupReplies: persisted.groupReplies ?? [],
      notificationsClearedAt: persisted.notificationsClearedAt ?? null,
      notificationsReadIds: persisted.notificationsReadIds ?? [],
      notificationsDismissedIds: persisted.notificationsDismissedIds ?? [],
      leads: persisted.leads ?? [],
      location: persisted.location ?? base.location,
      theme: persisted.theme ?? base.theme,
      aiTurns: persisted.aiTurns ?? [],
      sessionId: persisted.sessionId ?? base.sessionId,
      lots: [...userLots, ...base.lots],
      posts: [...userPosts, ...base.posts],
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
      userPosts: s.posts.filter((post) => post.author_profile_id === s.me.id),
      profiles: s.profiles,
      me: s.me,
      liked: s.liked,
      comments: s.comments,
      conversations: s.conversations,
      messages: s.messages,
      alerts: s.alerts,
      profileViews: s.profileViews.slice(0, 200),
      notifications: s.notifications,
      connections: s.connections,
      groups: s.groups,
      groupMembers: s.groupMembers,
      groupTopics: s.groupTopics,
      groupReplies: s.groupReplies,
      notificationsClearedAt: s.notificationsClearedAt,
      notificationsReadIds: s.notificationsReadIds.slice(-400),
      notificationsDismissedIds: s.notificationsDismissedIds.slice(-400),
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

  /**
   * Hidratação single-flight: chamadas repetidas (StrictMode, remontagem do
   * shell, retry) reaproveitam a mesma execução — dois `setState` concorrentes
   * com respostas diferentes eram a outra metade do "pisca-pisca".
   */
  private hydratePromise: Promise<void> | null = null;
  /** Upsert de consolidação do perfil: no máximo uma vez por sessão. */
  private profileSynced = false;

  hydrate(): Promise<void> {
    if (!this.hydratePromise) this.hydratePromise = this.runHydrate();
    return this.hydratePromise;
  }

  private async runHydrate(): Promise<void> {
    if (!supabase) {
      this.setState(
        {
          hydrated: true,
          remote: false,
          authUserId: null,
          diagnostics: {
            ...emptyDiagnostics(),
            feedSource: 'local',
            demoCatalog: true,
            message:
              'Supabase não configurado neste build (VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY ausentes): o feed usa o catálogo local de demonstração (selo demo).',
          },
        },
        false,
      );
      return;
    }
    const client = supabase;
    const diag = emptyDiagnostics();
    diag.configured = true;
    try {
      const identity = await authIdentity();
      const authId = identity.uid;
      diag.auth = identity.kind;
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
      // Cada consulta entra no diagnóstico: erro de GRANT/RLS (42501) ou tabela
      // vazia aparecem com a mensagem crua do Postgres, em vez de virar "feed
      // vazio" sem explicação.
      diag.lots = lotsRes.error
        ? emptyStatus(lotsRes.error.message)
        : okStatus(lotsRes.data?.length ?? 0);
      diag.banners = bannersRes.error
        ? emptyStatus(bannersRes.error.message)
        : okStatus(bannersRes.data?.length ?? 0);
      diag.prices = priceRes.error
        ? emptyStatus(priceRes.error.message)
        : okStatus(priceRes.data?.length ?? 0);
      diag.profiles = profilesRes.error
        ? emptyStatus(profilesRes.error.message)
        : okStatus(profilesRes.data?.length ?? 0);
      diag.comments = commentsRes.error
        ? emptyStatus(commentsRes.error.message)
        : okStatus(commentsRes.data?.length ?? 0);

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
          // `professions` ainda não existe no Supabase (só `specialty`): mantém a
          // escolha local. O registro remoto também passa pela limpeza de demo
          // (versões antigas gravavam "Fazenda Demo" via upsert) e é mesclado com
          // o local para um registro vazio não apagar nome/foto/capa na tela.
          const cleanRemote = sanitizeLegacyProfile({
            ...remoteMe,
            professions: remoteMe.professions?.length
              ? remoteMe.professions
              : this.state.me.professions,
          });
          me = mergeProfiles(this.state.me, cleanRemote);
          if (!this.profileSynced && profileNeedsSync(cleanRemote, me)) {
            // Remoto incompleto: reenvia o consolidado uma única vez por sessão
            // (sem repetir escrita a cada boot e sem bloquear a renderização).
            this.profileSynced = true;
            void upsertProfileRow(client, profileToRow(me));
          }
        } else {
          me = { ...this.state.me, id: authId };
          // Só cria linha quando existe identidade de verdade: evita gravar um
          // perfil em branco que voltaria no próximo hydrate.
          if (hasIdentity(me)) {
            void upsertProfileRow(client, profileToRow(me));
          }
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

      let conversations: Conversation[] = [];
      let groupedMessages: Record<string, Message[]> = {};
      let convsOk = true;
      let messagesOk = true;
      let likesOk = true;
      let liked: Record<string, boolean> = this.state.liked;
      let alerts = this.state.alerts;
      let notifications = this.state.notifications;
      let profileViews = this.state.profileViews;

      if (authId) {
        const [likesRes, convsRes, alertsRes, notificationsRes, viewsRes] = await Promise.all([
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
          // Visitas ao meu perfil (RLS deixa o dono ler só as próprias linhas).
          client
            .from('profile_views')
            .select('*')
            .eq('profile_id', authId)
            .order('last_viewed_at', { ascending: false })
            .limit(200),
        ]);
        if (!alertsRes.error) {
          alerts = (alertsRes.data as unknown as Alert[] | null) ?? [];
        }
        if (!notificationsRes.error) {
          notifications = applyNotificationState(
            (notificationsRes.data as unknown as AppNotification[] | null) ?? [],
            this.state,
          );
        }
        // `profile_views` pode ainda não existir (migration não aplicada): erro é
        // ignorado e a lista local continua — nada quebra no perfil.
        if (!viewsRes.error) {
          profileViews = (viewsRes.data as unknown as ProfileView[] | null) ?? [];
        }
        convsOk = !convsRes.error;
        likesOk = !likesRes.error;
        // Likes só são substituídos quando a consulta deu certo: uma falha de
        // rede não pode apagar os corações já marcados no aparelho.
        liked = likesOk
          ? ((likesRes.data as { lot_id?: string }[] | null) ?? []).reduce<
              Record<string, boolean>
            >((acc, row) => {
              if (row.lot_id) acc[row.lot_id] = true;
              return acc;
            }, {})
          : this.state.liked;

        const convRows = (convsRes.data as unknown as Record<string, unknown>[] | null) ?? [];
        conversations = convRows.map((row) => {
          const lotId = row.lot_id ? String(row.lot_id) : null;
          const lot = lotId
            ? [...remoteLots, ...localUserLots].find((item) => item.id === lotId)
            : undefined;
          const kind = row.kind === 'direct' ? 'direct' : 'lot';
          return {
            id: String(row.id),
            lot_id: lotId,
            kind,
            lot_title: lot?.title ?? (kind === 'direct' ? 'Conversa direta' : 'Lote'),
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

      // Comunidade: carrega do Supabase quando as tabelas existem; se a migration
      // ainda não foi aplicada, segue com o estado local sem quebrar o app.
      let connections = this.state.connections;
      let groups = this.state.groups;
      let groupMembers = this.state.groupMembers;
      let groupTopics = this.state.groupTopics;
      let groupReplies = this.state.groupReplies;
      try {
        const [groupsRes, membersRes, topicsRes, repliesRes, connectionsRes] = await Promise.all([
          client.from('groups').select('*').limit(200),
          client.from('group_members').select('*').limit(2000),
          client.from('group_topics').select('*').limit(1000),
          client.from('group_replies').select('*').limit(4000),
          client.from('connections').select('*').limit(2000),
        ]);
        if (!groupsRes.error) groups = (groupsRes.data as unknown as CommunityGroup[] | null) ?? [];
        if (!membersRes.error) {
          groupMembers = (membersRes.data as unknown as GroupMember[] | null) ?? [];
        }
        if (!topicsRes.error) groupTopics = (topicsRes.data as unknown as GroupTopic[] | null) ?? [];
        if (!repliesRes.error) {
          groupReplies = (repliesRes.data as unknown as GroupReply[] | null) ?? [];
        }
        if (!connectionsRes.error) {
          const rows =
            (connectionsRes.data as unknown as
              | { profile_id: string; target_profile_id: string }[]
              | null) ?? [];
          connections = rows.reduce<Record<string, string[]>>((acc, row) => {
            acc[row.profile_id] = [...(acc[row.profile_id] ?? []), row.target_profile_id];
            return acc;
          }, {});
        }
      } catch {
        /* tabelas ainda não migradas: mantém o estado local */
      }

      // ---------------------------------------------------- diagnóstico
      const problems: string[] = [];
      if (diag.lots.error) problems.push(`lotes: ${diag.lots.error}`);
      if (diag.profiles.error) problems.push(`perfis: ${diag.profiles.error}`);
      if (diag.comments.error) problems.push(`comentários: ${diag.comments.error}`);
      if (diag.prices.error) problems.push(`preços: ${diag.prices.error}`);
      if (diag.banners.error) problems.push(`banners: ${diag.banners.error}`);
      if (diag.auth === 'nenhuma') {
        problems.push('sessão: login anônimo indisponível (escrita autenticada bloqueada)');
      }
      // `public.lots` vazia (consulta OK, 0 linhas) → catálogo local de demonstração
      // com selo `demo` e aviso explícito, em vez de feed vazio sem explicação.
      // Erro de RLS/rede NÃO ativa fallback (fica só com anúncios locais).
      const liveEmpty = diag.lots.ok && diag.lots.rows === 0;
      const demoFallback = liveEmpty && localUserLots.length === 0 && !this.demoOptOut;
      if (liveEmpty) {
        problems.push(
          'lotes: consulta OK (0 linhas) — NÃO é RLS/GRANT nem erro de API; public.lots está vazia. ' +
            'Nenhuma fonte de ingestão está habilitada (ingestion/sources.json: todas com enabled:false e URL placeholder) ' +
            'ou a ingestão nunca rodou com --write (SUPABASE_SERVICE_ROLE_KEY). Confira com `npm run ingest -- --check`. ' +
            (demoFallback
              ? 'Feed em modo demonstração: catálogo local de exemplo com selo demo — não são anúncios reais.'
              : 'Feed real vazio (catálogo demo ocultado nesta sessão).'),
        );
      }
      diag.priceSource = diag.prices.error || diag.prices.rows === 0 ? 'referencia' : 'remoto';
      diag.at = new Date().toISOString();
      diag.demoCatalog = demoFallback;
      diag.feedSource = demoFallback ? 'demo' : 'remoto';
      diag.message = problems.join(' • ');
      if (diag.message) console.warn(`[arroboi][feed] ${diag.message}`, diag);
      else if (import.meta.env.DEV) {
        console.info(`[arroboi][feed] ${diag.lots.rows} lote(s) do Supabase`, diag);
      }

      this.setState(
        {
          // Dado real (Postgres + anúncios deste aparelho). Com `public.lots`
          // vazia, entra o catálogo demo — selo `demo` no topo + aviso no feed.
          lots: demoFallback ? [...SEED_LOTS] : [...localUserLots, ...remoteLots],
          profiles,
          me,
          liked,
          // Comentários remotos só substituem os locais quando a consulta deu
          // certo (falha de rede não pode sumir com a conversa do lote).
          comments: commentsRes.error ? this.state.comments : groupedComments,
          alerts,
          profileViews,
          notifications,
          connections,
          groups,
          groupMembers,
          groupTopics,
          groupReplies,
          conversations: convsOk ? conversations : this.state.conversations,
          messages: messagesOk ? groupedMessages : this.state.messages,
          banners: bannersRes.error
            ? this.state.banners
            : ((bannersRes.data as unknown as AdBanner[] | null) ?? []),
          // `price_history` vazio (tabela sem carga, RLS ou erro) NÃO apaga o
          // histórico local: os gráficos do feed e do lote continuam com a
          // referência e a UI rotula como "histórico", nunca "tempo real".
          priceHistory: pickPriceHistory(
            priceRes.error ? null : (priceRes.data as unknown as PricePoint[] | null),
            this.state.priceHistory,
          ),
          priceSource: diag.priceSource,
          diagnostics: diag,
          hydrated: true,
          remote: true,
          authUserId: authId,
        },
        false,
      );
      this.startRealtime();
      this.startAuthWatch();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      diag.at = new Date().toISOString();
      diag.feedSource = 'local';
      diag.message = `Falha ao consultar o Supabase: ${message}`;
      console.error(`[arroboi][feed] ${diag.message}`, error);
      // Sem resposta do banco, nada de catálogo de exemplo se passando por
      // anúncio real: ficam só os anúncios publicados neste aparelho.
      this.setState(
        {
          hydrated: true,
          remote: false,
          authUserId: null,
          lots: this.state.lots.filter((lot) => lot.origin === 'usuario'),
          diagnostics: diag,
        },
        false,
      );
    }
  }

  /**
   * Nova tentativa manual de hidratação (botão do diagnóstico em "Mais").
   * Sem isto, `hydrate()` era single-flight: uma falha de rede na abertura
   * deixava o app preso no estado local até recarregar a página.
   */
  retryHydrate(): Promise<void> {
    this.hydratePromise = null;
    this.profileSynced = false;
    this.demoOptOut = false;
    return this.hydrate();
  }

  /** Opt-out da sessão para o fallback demo (botão "Ver banco ao vivo"). */
  private demoOptOut = false;

  /**
   * Alterna explicitamente entre o catálogo de demonstração (quando public.lots
   * está vazia: consulta OK, 0 linhas) e o feed real vazio. O selo `demo`
   * acompanha o catálogo enquanto ele está visível; dado real nunca o recebe.
   */
  setDemoCatalogVisible(visible: boolean): void {
    const liveEmpty = this.state.diagnostics.lots.ok && this.state.diagnostics.lots.rows === 0;
    if (!liveEmpty) return;
    this.demoOptOut = !visible;
    const userLots = this.state.lots.filter((lot) => lot.origin === 'usuario');
    if (visible) {
      // Nunca duplica id: se um anúncio local usar o id de um lote demo, o local
      // vence e a cópia seed correspondente fica fora do feed.
      const userIds = new Set(userLots.map((lot) => lot.id));
      const demoLots = SEED_LOTS.filter((lot) => !userIds.has(lot.id));
      this.setState({
        lots: [...userLots, ...demoLots],
        diagnostics: { ...this.state.diagnostics, demoCatalog: true, feedSource: 'demo' },
      });
    } else {
      this.setState({
        lots: userLots,
        diagnostics: { ...this.state.diagnostics, demoCatalog: false, feedSource: 'remoto' },
      });
    }
  }

  async loadIngestionRuns(): Promise<void> {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('ingestion_runs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(20);
    if (error) console.warn(`[arroboi][ingestão] ${error.message}`);
    this.setState(
      {
        ingestionRuns: error ? [] : ((data as unknown as IngestionRun[] | null) ?? []),
        diagnostics: {
          ...this.state.diagnostics,
          runs: error ? emptyStatus(error.message) : okStatus(data?.length ?? 0),
        },
      },
      false,
    );
  }

  private realtimeStarted = false;

  /**
   * Acompanha a sessão do Supabase: quando o link de confirmação/link mágico
   * abre `/perfil`, o supabase-js cria a sessão (`detectSessionInUrl`) e dispara
   * `SIGNED_IN` — sem este listener o `me.email` só apareceria no próximo reload.
   */
  private authWatched = false;

  private startAuthWatch(): void {
    if (!supabase || this.authWatched) return;
    this.authWatched = true;
    supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user;
      if (event === 'SIGNED_OUT' || !user) {
        this.setState({ authUserId: null, me: { ...this.state.me, email: '' } }, false);
        return;
      }
      const email = user.email ?? '';
      if (!email || this.state.me.email === email) return;
      this.setState({ authUserId: user.id, me: { ...this.state.me, email } }, false);
    });
  }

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
          // Mensagem com foto pode ir sem texto: a prévia da lista mostra "Foto enviada".
          const preview = row.body || (row.media_url ? 'Foto enviada' : '');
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
                      last_message: preview,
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
    if (error) {
      console.warn(`[arroboi][feed] realtime: falha ao reler lotes — ${error.message}`);
      this.setState(
        {
          diagnostics: {
            ...this.state.diagnostics,
            at: new Date().toISOString(),
            lots: emptyStatus(error.message),
          },
        },
        false,
      );
      return;
    }
    if (!data) return;
    const remoteLots = (data as unknown as Lot[]).map((row) =>
      mapRemoteLot(row as unknown as Record<string, unknown>),
    );
    const remoteIds = new Set(remoteLots.map((lot) => lot.id));
    const localUserLots = this.state.lots.filter(
      (lot) => lot.origin === 'usuario' && !remoteIds.has(lot.id),
    );
    // Mesma regra do hydrate: banco vazio (0 linhas) mantém o catálogo demo com
    // selo; quando chegam lotes reais, o feed passa a ser só Postgres + locais.
    const liveEmpty = remoteLots.length === 0;
    const demoFallback = liveEmpty && localUserLots.length === 0 && !this.demoOptOut;
    this.setState(
      {
        lots: demoFallback ? [...SEED_LOTS] : [...localUserLots, ...remoteLots],
        diagnostics: {
          ...this.state.diagnostics,
          at: new Date().toISOString(),
          lots: okStatus(remoteLots.length),
          demoCatalog: demoFallback,
          feedSource: demoFallback ? 'demo' : 'remoto',
        },
      },
      false,
    );
  }
}

/**
 * Escolhe a série de preços a exibir. Remoto com dados vence; remoto vazio ou
 * com erro mantém o histórico que o app já tem (nunca zera o gráfico).
 */
export function pickPriceHistory(
  remote: PricePoint[] | null | undefined,
  current: PricePoint[],
): PricePoint[] {
  return remote && remote.length > 0 ? remote : current;
}

function mapRemoteLot(row: Record<string, unknown>): Lot {
  const r = row as unknown as Lot;
  const featuredUntil = r.featured_until ?? null;
  const featuredTime = parseDate(featuredUntil);
  return {
    ...r,
    media_urls: r.media_urls?.length ? r.media_urls : ['/media/fallback-gado.webp'],
    owner_name: r.owner_name ?? r.farm_name ?? 'Anunciante Arroboi',
    whatsapp: normalizeWhatsApp(r.whatsapp) ?? undefined,
    is_featured: Boolean(r.is_featured) && (featuredTime === null || featuredTime > Date.now()),
    is_sponsored: Boolean(r.is_sponsored),
    sponsor_tier: r.sponsor_tier ?? null,
    event_at: r.event_at ?? null,
    expires_at: r.expires_at ?? null,
    is_active: r.is_active !== false,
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
    avatar_url: profile.avatar_url,
    cover_url: profile.cover_url,
    specialty: profile.specialty,
    handle: profile.handle,
    email: profile.email,
    instagram: profile.instagram,
    links: profile.links ?? [],
    photos: profile.photos ?? [],
    breeds: profile.breeds ?? [],
    production_cycles: profile.production_cycles ?? [],
    management_types: profile.management_types ?? [],
    cattle_breeds: profile.cattle_breeds ?? [],
  };
}


/** Anúncios que devem aparecer no feed/agenda agora. */
export function visibleLots(lots: Lot[]): Lot[] {
  return lots.filter((lot) => isLotVisible(lot));
}

export const store = new ArroboiStore();
