import type {
  Alert,
  AppNotification,
  CommunityGroup,
  Conversation,
  CountryCode,
  GroupCategory,
  GroupMember,
  GroupReply,
  GroupTopic,
  GroupVisibility,
  LeadEventType,
  LocationFilter,
  Lot,
  LotCategory,
  LotComment,
  Message,
  MessageMediaType,
  Profile,
  ProfileSuggestion,
  ProfileView,
} from '../types';
import { store, type NewLotInput, type NewPostInput, type ThemeMode } from './store';
import { resetAuthCache, runRemote, supabase } from './supabase';
import { toBrl } from './format';
import { normalizeWhatsApp } from './commercial';
import { markCountedThisSession, shouldCountView } from './profileViews';
import { upsertProfileRow } from './profile';
import { rankSuggestions, suggestionReason } from './suggestions';
import {
  groupCategoryLabel,
  handleInUse,
  isValidEmail,
  isValidHandle,
  normalizeHandle,
  normalizeInstagram,
  normalizeLink,
} from './community';
import type { AiTurn } from './ai';
import type { SellerPost } from '../types';

const DAY_MS = 86_400_000;
const DIRECT_SALE_DAYS = 60;
const AUCTION_EXTRA_DAYS = 7;

const nowIso = () => new Date().toISOString();
const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function getLot(id: string | undefined): Lot | undefined {
  return store.state.lots.find((lot) => lot.id === id);
}

export function likeCount(lot: Lot): number {
  return lot.likes_count + (store.state.liked[lot.id] ? 1 : 0);
}

export function commentsFor(lotId: string): LotComment[] {
  return (store.state.comments[lotId] ?? []).filter((comment) => !comment.is_hidden);
}

export function commentCount(lot: Lot): number {
  return lot.comments_count + commentsFor(lot.id).length;
}

export async function toggleLike(lot: Lot): Promise<void> {
  const liked = { ...store.state.liked };
  const isLiked = !liked[lot.id];
  if (isLiked) liked[lot.id] = true;
  else delete liked[lot.id];
  store.setState({ liked });

  if (supabase) {
    void runRemote(async (client, uid) => {
      if (isLiked) {
        await client.from('lot_likes').upsert(
          {
            lot_id: lot.id,
            profile_id: uid,
            session_id: store.state.sessionId,
          },
          { onConflict: 'lot_id,session_id' },
        );
      } else {
        await client
          .from('lot_likes')
          .delete()
          .eq('lot_id', lot.id)
          .eq('profile_id', uid);
      }
    });
  }
}

export async function addComment(lotId: string, body: string): Promise<LotComment | null> {
  const clean = body.trim().slice(0, 480);
  if (!clean) return null;
  const me = store.state.me;
  const comment: LotComment = {
    id: uid('comment'),
    lot_id: lotId,
    author_id: me.id,
    author_name: me.name,
    author_country: me.country_code,
    body: clean,
    created_at: nowIso(),
    is_hidden: false,
    reports: 0,
  };
  const existing = store.state.comments[lotId] ?? [];
  store.setState({ comments: { ...store.state.comments, [lotId]: [...existing, comment] } });
  trackLead('chat_started', { lotId });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('lot_comments').insert({
        id: comment.id,
        lot_id: lotId,
        author_id: uid,
        author_name: me.name,
        author_country: me.country_code,
        body: clean,
      });
    });
  }
  return comment;
}

export function reportComment(lotId: string, commentId: string): void {
  const list = store.state.comments[lotId] ?? [];
  const updated = list.map((comment) =>
    comment.id === commentId
      ? { ...comment, reports: comment.reports + 1, is_hidden: comment.reports + 1 >= 3 }
      : comment,
  );
  store.setState({ comments: { ...store.state.comments, [lotId]: updated } });
  const target = updated.find((comment) => comment.id === commentId);
  if (supabase && target) {
    void runRemote(async (client) => {
      await client
        .from('lot_comments')
        .update({ reports: target.reports, is_hidden: target.is_hidden })
        .eq('id', commentId);
    });
  }
}

export function incrementView(lot: Lot): void {
  const day = new Date().toISOString().slice(0, 10);
  const key = `arroboi.view.${lot.id}.${day}`;
  try {
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, '1');
  } catch {
    /* sessionStorage indisponível */
  }
  const updated = store.state.lots.map((item) =>
    item.id === lot.id ? { ...item, views_count: item.views_count + 1 } : item,
  );
  store.setState({ lots: updated });
  if (supabase) {
    supabase
      .rpc('increment_lot_view', {
        p_lot_id: lot.id,
        p_day: day,
        p_session: store.state.sessionId,
      })
      .then(
        () => undefined,
        () => undefined,
      );
  }
}

export function createLot(input: NewLotInput): Lot {
  const me = store.state.me;
  const createdAt = nowIso();
  // ID criado antes do objeto para o anúncio apontar para a própria URL pública.
  const lotId = uid('lot');
  const whatsapp = normalizeWhatsApp(input.whatsapp) ?? normalizeWhatsApp(me.whatsapp) ?? undefined;
  const eventAt = input.eventAt ? new Date(input.eventAt).toISOString() : null;
  const defaultExpiry = eventAt
    ? new Date(Date.parse(eventAt) + AUCTION_EXTRA_DAYS * DAY_MS).toISOString()
    : new Date(Date.now() + DIRECT_SALE_DAYS * DAY_MS).toISOString();
  const lot: Lot = {
    id: lotId,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    category_label: input.categoryLabel,
    breed: input.breed,
    sex: input.sex,
    quantity: input.quantity,
    avg_weight_kg: input.avgWeightKg,
    age_months: input.ageMonths,
    price: input.priceOnRequest ? 0 : input.price,
    price_on_request: Boolean(input.priceOnRequest),
    price_unit: input.priceUnit,
    currency: input.currency,
    price_brl_est: input.priceOnRequest ? 0 : toBrl(input.price, input.currency),
    country_code: input.countryCode,
    state: input.state,
    city: input.city,
    region: input.city,
    lat: -20.4697,
    lng: -54.6201,
    farm_name: input.farmName || me.farm_name,
    source_type: input.sourceType,
    origin: 'usuario',
    media_urls: input.mediaUrl ? [input.mediaUrl] : [],
    video_url: input.videoUrl,
    health_notes: input.healthNotes,
    is_featured: false,
    featured_until: null,
    is_sponsored: false,
    sponsor_tier: null,
    views_count: 0,
    likes_count: 0,
    comments_count: 0,
    owner_profile_id: me.id,
    owner_name: input.farmName || me.name,
    whatsapp,
    freight_brl_per_head: 18,
    created_at: createdAt,
    last_seen_at: createdAt,
    is_active: true,
    source_hash: `usuario:${uid('src')}`,
    raw_source_url: `${window.location.origin}/lote/${lotId}`,
    live_url: input.liveUrl,
    genetic_type: input.geneticType,
    registration: input.registration,
    reproductive_status: input.reproductiveStatus,
    dg_note: input.dgNote,
    semen_bull: input.semenBull,
    semen_type: input.semenType,
    semen_doses: input.semenDoses,
    semen_shipping: input.semenShipping,
    auction_house: input.auctionHouse,
    lot_number: input.lotNumber,
    auction_status:
      input.sourceType === 'leilao' ? input.auctionStatus ?? 'upcoming' : undefined,
    event_at: input.sourceType === 'leilao' ? eventAt : null,
    expires_at: input.expiresAt ? new Date(input.expiresAt).toISOString() : defaultExpiry,
  };
  store.setState({ lots: [lot, ...store.state.lots] });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('lots').insert({ ...lotToRow(lot), owner_profile_id: uid });
    });
  }
  return lot;
}

/** Edita campos de um anúncio do próprio vendedor e mantém o feed em sincronia. */
export function updateLot(lotId: string, patch: Partial<Lot>): void {
  const existing = store.state.lots.find((lot) => lot.id === lotId);
  if (!existing) return;
  const next: Lot = {
    ...existing,
    ...patch,
    price_brl_est:
      patch.price !== undefined || patch.currency !== undefined
        ? toBrl(patch.price ?? existing.price, patch.currency ?? existing.currency)
        : existing.price_brl_est,
    whatsapp: normalizeWhatsApp(patch.whatsapp ?? existing.whatsapp) ?? existing.whatsapp,
    last_seen_at: nowIso(),
  };
  store.setState({ lots: store.state.lots.map((lot) => (lot.id === lotId ? next : lot)) });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('lots').update(lotToRow(next)).eq('id', lotId);
    });
  }
}

/** Remove o anúncio do feed e do perfil (o histórico remoto é apagado). */
export function deleteLot(lotId: string): void {
  store.setState({ lots: store.state.lots.filter((lot) => lot.id !== lotId) });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('lots').delete().eq('id', lotId);
    });
  }
}

/** Publica um aviso/comunicado do vendedor direto no feed. */
export function createPost(input: NewPostInput): SellerPost {
  const me = store.state.me;
  const post: SellerPost = {
    id: uid('post'),
    author_profile_id: me.id,
    author_name: input.farmName || me.farm_name || me.name,
    author_whatsapp: normalizeWhatsApp(input.whatsapp ?? me.whatsapp) ?? undefined,
    title: input.title.trim(),
    body: input.body.trim(),
    media_urls: input.mediaUrl ? [input.mediaUrl] : [],
    country_code: input.countryCode,
    state: input.state,
    city: input.city,
    created_at: nowIso(),
    is_active: true,
    pinned: Boolean(input.pinned),
  };
  store.setState({ posts: [post, ...store.state.posts] });
  return post;
}

export function updatePost(postId: string, patch: Partial<SellerPost>): void {
  store.setState({
    posts: store.state.posts.map((post) =>
      post.id === postId ? { ...post, ...patch } : post,
    ),
  });
}

export function deletePost(postId: string): void {
  store.setState({ posts: store.state.posts.filter((post) => post.id !== postId) });
}

export function setPostActive(postId: string, isActive: boolean): void {
  updatePost(postId, { is_active: isActive });
}

export function lotToRow(lot: Lot): Record<string, unknown> {
  return {
    id: lot.id,
    title: lot.title,
    description: lot.description,
    category: lot.category,
    category_label: lot.category_label,
    breed: lot.breed,
    sex: lot.sex,
    quantity: lot.quantity,
    avg_weight_kg: lot.avg_weight_kg,
    age_months: lot.age_months,
    price: lot.price,
    price_unit: lot.price_unit,
    currency: lot.currency,
    price_brl_est: lot.price_brl_est,
    country_code: lot.country_code,
    state: lot.state,
    city: lot.city,
    region: lot.region,
    lat: lot.lat,
    lng: lot.lng,
    farm_name: lot.farm_name,
    source_type: lot.source_type,
    origin: lot.origin,
    media_urls: lot.media_urls,
    video_url: lot.video_url,
    health_notes: lot.health_notes,
    is_active: lot.is_active,
    is_featured: lot.is_featured,
    featured_until: lot.featured_until,
    is_sponsored: lot.is_sponsored,
    sponsor_tier: lot.sponsor_tier,
    owner_profile_id: lot.owner_profile_id,
    whatsapp: lot.whatsapp,
    source_hash: lot.source_hash,
    raw_source_url: lot.raw_source_url,
    live_url: lot.live_url,
    auction_house: lot.auction_house,
    lot_number: lot.lot_number,
    auction_status: lot.auction_status,
    event_at: lot.event_at ?? null,
    expires_at: lot.expires_at ?? null,
    price_on_request: Boolean(lot.price_on_request),
    genetic_type: lot.genetic_type,
    registration: lot.registration,
    reproductive_status: lot.reproductive_status,
    dg_note: lot.dg_note,
    semen_bull: lot.semen_bull,
    semen_type: lot.semen_type,
    semen_doses: lot.semen_doses,
    semen_shipping: lot.semen_shipping,
    last_seen_at: lot.last_seen_at,
  };
}

export function updateProfile(patch: Partial<Profile>): void {
  const me = {
    ...store.state.me,
    ...patch,
    whatsapp: normalizeWhatsApp(patch.whatsapp ?? store.state.me.whatsapp) ?? undefined,
  };
  const profiles = store.state.profiles.some((p) => p.id === me.id)
    ? store.state.profiles.map((p) => (p.id === me.id ? me : p))
    : [me, ...store.state.profiles];
  store.setState({ me, profiles });
  if (supabase) {
    void runRemote(async (client, uid) => {
      const row: Record<string, unknown> = {
        id: uid,
        name: me.name,
        type: me.type,
        country_code: me.country_code,
        state: me.state,
        city: me.city,
        farm_name: me.farm_name,
        whatsapp: me.whatsapp,
        bio: me.bio,
        avatar_url: me.avatar_url,
        cover_url: me.cover_url,
        specialty: me.specialty,
        handle: me.handle,
        email: me.email,
        instagram: me.instagram,
        links: me.links ?? [],
        photos: me.photos ?? [],
        breeds: me.breeds ?? [],
        production_cycles: me.production_cycles ?? [],
        management_types: me.management_types ?? [],
        cattle_breeds: me.cattle_breeds ?? [],
      };
      // Colunas de migrations recentes (raças + tags do Produtor Rural) podem
      // ainda não existir no banco: `upsertProfileRow` reenvia sem elas.
      await upsertProfileRow(client, row);
    });
  }
}

export function setLocation(location: LocationFilter): void {
  store.setState({ location });
}

export function setTheme(theme: ThemeMode): void {
  store.setState({ theme });
}

/** Alterna claro/escuro a partir do ícone do header (persistido no localStorage). */
export function toggleTheme(): void {
  setTheme(store.state.theme === 'dark' ? 'light' : 'dark');
}

export function trackLead(
  eventType: LeadEventType,
  options: { lotId?: string | null; bannerId?: string | null; countryCode?: CountryCode | null } = {},
): void {
  const event = {
    id: uid('lead'),
    lot_id: options.lotId ?? null,
    banner_id: options.bannerId ?? null,
    profile_id: store.state.me.id,
    event_type: eventType,
    country_code:
      options.countryCode ??
      (options.lotId ? store.state.lots.find((lot) => lot.id === options.lotId)?.country_code ?? null : null),
    created_at: nowIso(),
  };
  store.setState({ leads: [event, ...store.state.leads].slice(0, 400) });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('lead_events').insert({
        lot_id: event.lot_id,
        banner_id: event.banner_id,
        profile_id: uid,
        event_type: event.event_type,
        country_code: event.country_code,
      });
    });
  }
}

export function conversationForLot(lotId: string): Conversation | undefined {
  return store.state.conversations.find((conversation) => conversation.lot_id === lotId);
}

export function startConversation(lot: Lot, firstMessage?: string): Conversation {
  const existing = conversationForLot(lot.id);
  if (existing) {
    if (firstMessage?.trim()) sendMessage(existing.id, firstMessage, 'text');
    return existing;
  }
  const conversation: Conversation = {
    id: uid('conv'),
    lot_id: lot.id,
    kind: 'lot',
    lot_title: lot.title,
    lot_media: lot.media_urls[0] ?? '/media/fallback-gado.webp',
    participant_id: lot.owner_profile_id ?? 'p_anunciante',
    participant_name: lot.owner_name,
    participant_country: lot.country_code,
    buyer_id: store.state.authUserId ?? undefined,
    last_message: firstMessage?.trim() || 'Conversa iniciada pelo chat do lote.',
    last_message_at: nowIso(),
    unread: 0,
    blocked: false,
    reported: false,
  };
  store.setState({
    conversations: [conversation, ...store.state.conversations],
    messages: { ...store.state.messages, [conversation.id]: [] },
  });
  const localMessage = firstMessage?.trim()
    ? sendMessage(conversation.id, firstMessage, 'text', false)
    : null;
  if (supabase) {
    void runRemote(async (client, uidValue) => {
      const { error } = await client.from('conversations').upsert(
        {
          id: conversation.id,
          lot_id: conversation.lot_id,
          participant_id: conversation.participant_id,
          participant_name: conversation.participant_name,
          participant_country: conversation.participant_country,
          buyer_id: uidValue,
          last_message: conversation.last_message,
          last_message_at: conversation.last_message_at,
          unread: 0,
        },
        { onConflict: 'id' },
      );
      if (error || !localMessage) return;
      await client.from('messages').insert({
        id: localMessage.id,
        conversation_id: conversation.id,
        sender_id: uidValue,
        sender_name: localMessage.sender_name,
        body: localMessage.body,
        kind: localMessage.kind,
      });
    });
  }
  trackLead('chat_started', { lotId: lot.id });
  return conversation;
}

/** Conversa direta já aberta com um perfil (se existir). */
export function conversationWithProfile(profileId: string): Conversation | undefined {
  return store.state.conversations.find(
    (conversation) => conversation.kind === 'direct' && conversation.participant_id === profileId,
  );
}

/**
 * Abre (ou reaproveita) a conversa direta com um perfil, sem lote.
 *
 * Usada pelo botão "Mensagem" das sugestões de conexão. A migration 20261228
 * criou `conversations.kind = 'direct'` e liberou `lot_id` nulo; se ela ainda
 * não tiver sido aplicada, a conversa funciona no aparelho e a gravação remota
 * falha em silêncio (mesmo comportamento degradado do resto do app).
 */
export function startDirectConversation(target: Profile, firstMessage?: string): Conversation {
  const existing = conversationWithProfile(target.id);
  if (existing) {
    if (firstMessage?.trim()) sendMessage(existing.id, firstMessage, 'text');
    return existing;
  }
  const name = target.farm_name?.trim() || target.name.trim() || 'Perfil';
  const conversation: Conversation = {
    id: uid('conv'),
    lot_id: null,
    kind: 'direct',
    lot_title: 'Conversa direta',
    lot_media: target.avatar_url || '/media/fallback-gado.webp',
    participant_id: target.id,
    participant_name: target.handle ? `${name} (@${target.handle})` : name,
    participant_country: target.country_code,
    buyer_id: store.state.authUserId ?? undefined,
    last_message: firstMessage?.trim() || 'Conversa iniciada pelo Arroboi.',
    last_message_at: nowIso(),
    unread: 0,
    blocked: false,
    reported: false,
  };
  store.setState({
    conversations: [conversation, ...store.state.conversations],
    messages: { ...store.state.messages, [conversation.id]: [] },
  });
  const localMessage = firstMessage?.trim()
    ? sendMessage(conversation.id, firstMessage, 'text', false)
    : null;
  if (supabase) {
    void runRemote(async (client, uidValue) => {
      const { error } = await client.from('conversations').upsert(
        {
          id: conversation.id,
          lot_id: null,
          kind: 'direct',
          participant_id: target.id,
          participant_name: conversation.participant_name,
          participant_country: conversation.participant_country,
          buyer_id: uidValue,
          last_message: conversation.last_message,
          last_message_at: conversation.last_message_at,
          unread: 0,
        },
        { onConflict: 'id' },
      );
      if (error || !localMessage) return;
      await client.from('messages').insert({
        id: localMessage.id,
        conversation_id: conversation.id,
        sender_id: uidValue,
        sender_name: localMessage.sender_name,
        body: localMessage.body,
        kind: localMessage.kind,
      });
    });
  }
  return conversation;
}

/** Anexo de uma mensagem direta (foto comprimida enviada para o Storage). */
export interface MessageMedia {
  url: string;
  type: MessageMediaType;
}

export function sendMessage(
  conversationId: string,
  body: string,
  kind: Message['kind'] = 'text',
  persistRemote = true,
  media?: MessageMedia,
): Message | null {
  const clean = body.trim().slice(0, 600);
  const mediaUrl = media?.url ?? null;
  if (!clean && !mediaUrl) return null;
  const me = store.state.me;
  const message: Message = {
    id: uid('msg'),
    conversation_id: conversationId,
    sender_id: me.id,
    sender_name: me.name,
    body: clean,
    media_url: mediaUrl,
    media_type: media ? media.type : null,
    created_at: nowIso(),
    kind,
  };
  // Mensagem só com foto (sem texto) usa "Foto enviada" como prévia da lista.
  const preview = clean || 'Foto enviada';
  const list = store.state.messages[conversationId] ?? [];
  const conversations = store.state.conversations.map((conversation) =>
    conversation.id === conversationId
      ? {
          ...conversation,
          last_message: preview,
          last_message_at: message.created_at,
          unread: 0,
        }
      : conversation,
  );
  store.setState({
    messages: { ...store.state.messages, [conversationId]: [...list, message] },
    conversations,
  });
  if (supabase && persistRemote) {
    void runRemote(async (client, uidValue) => {
      const payload: Record<string, unknown> = {
        id: message.id,
        conversation_id: conversationId,
        sender_id: uidValue,
        sender_name: me.name,
        body: clean,
        kind,
      };
      if (mediaUrl) {
        payload.media_url = mediaUrl;
        payload.media_type = message.media_type ?? 'image';
      }
      const { error } = await client.from('messages').insert(payload);
      if (error && mediaUrl) {
        // Migration de mídia pendente (colunas novas): grava ao menos o aviso
        // de texto para a conversa não ficar sem resposta do outro lado.
        await client.from('messages').insert({
          id: message.id,
          conversation_id: conversationId,
          sender_id: uidValue,
          sender_name: me.name,
          body: preview,
          kind,
        });
      }
      await client
        .from('conversations')
        .update({
          last_message: preview,
          last_message_at: message.created_at,
          unread: 0,
        })
        .eq('id', conversationId);
    });
  }
  return message;
}

export function markConversationRead(conversationId: string): void {
  store.setState({
    conversations: store.state.conversations.map((conversation) =>
      conversation.id === conversationId ? { ...conversation, unread: 0 } : conversation,
    ),
  });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('conversations').update({ unread: 0 }).eq('id', conversationId);
    });
  }
}

export function toggleBlockConversation(conversationId: string): void {
  const current = store.state.conversations.find(
    (conversation) => conversation.id === conversationId,
  );
  const blocked = !current?.blocked;
  store.setState({
    conversations: store.state.conversations.map((conversation) =>
      conversation.id === conversationId ? { ...conversation, blocked } : conversation,
    ),
  });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('conversations').update({ blocked }).eq('id', conversationId);
    });
  }
}

export function reportConversation(conversationId: string): void {
  store.setState({
    conversations: store.state.conversations.map((conversation) =>
      conversation.id === conversationId
        ? { ...conversation, reported: true, blocked: true }
        : conversation,
    ),
  });
  if (supabase) {
    void runRemote(async (client) => {
      await client
        .from('conversations')
        .update({ reported: true, blocked: true })
        .eq('id', conversationId);
    });
  }
}

export function createAlert(input: {
  label: string;
  query: string;
  countryCode: CountryCode | 'ALL';
  state: string | null;
  radiusKm: number | null;
  category: LotCategory | null;
  maxPrice: number | null;
}): Alert {
  const alert: Alert = {
    id: uid('alert'),
    profile_id: store.state.me.id,
    label: input.label,
    query: input.query,
    country_code: input.countryCode,
    state: input.state,
    radius_km: input.radiusKm,
    category: input.category,
    max_price: input.maxPrice,
    created_at: nowIso(),
    is_active: true,
  };
  store.setState({ alerts: [alert, ...store.state.alerts] });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('alerts').insert({
        id: alert.id,
        profile_id: uid,
        label: alert.label,
        query: alert.query,
        country_code: alert.country_code,
        state: alert.state,
        radius_km: alert.radius_km,
        category: alert.category,
        max_price: alert.max_price,
      });
    });
  }
  return alert;
}

export function toggleAlert(alertId: string): void {
  const next = !store.state.alerts.find((alert) => alert.id === alertId)?.is_active;
  store.setState({
    alerts: store.state.alerts.map((alert) =>
      alert.id === alertId ? { ...alert, is_active: next } : alert,
    ),
  });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('alerts').update({ is_active: next }).eq('id', alertId);
    });
  }
}

export function removeAlert(alertId: string): void {
  store.setState({ alerts: store.state.alerts.filter((alert) => alert.id !== alertId) });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('alerts').delete().eq('id', alertId);
    });
  }
}

export function addNotification(
  title: string,
  body: string,
  kind: AppNotification['kind'] = 'system',
  lotId?: string,
): void {
  const notification: AppNotification = {
    id: uid('notification'),
    title,
    body,
    kind,
    lot_id: lotId,
    created_at: nowIso(),
    read: false,
  };
  store.setState({ notifications: [notification, ...store.state.notifications] });
  if (supabase) {
    void runRemote(async (client, uidValue) => {
      await client.from('notifications').insert({
        id: notification.id,
        profile_id: uidValue,
        title,
        body,
        kind,
        lot_id: lotId ?? null,
      });
    });
  }
}

export function markNotificationsRead(): void {
  const current = store.state.notifications;
  const unreadIds = current.filter((notification) => !notification.read).map((n) => n.id);
  // Idempotente: sem não lidas não gera novo estado (nem persistência extra).
  if (!unreadIds.length) return;
  const readIds = Array.from(new Set([...store.state.notificationsReadIds, ...unreadIds])).slice(-400);
  store.setState({
    notifications: current.map((notification) => ({
      ...notification,
      read: true,
    })),
    notificationsReadIds: readIds,
  });
}

/**
 * "Limpar" definitivo: guarda o instante + os IDs removidos para que nenhum
 * re-seed/hidratação (localStorage ou Supabase) ressuscite o item fantasma.
 */
export function clearNotifications(): void {
  const current = store.state.notifications;
  const ids = current.map((notification) => notification.id);
  const dismissedIds = Array.from(
    new Set([...store.state.notificationsDismissedIds, ...ids]),
  ).slice(-400);
  store.setState({
    notifications: [],
    notificationsClearedAt: nowIso(),
    notificationsDismissedIds: dismissedIds,
  });
  if (supabase && ids.length) {
    void runRemote(async (client) => {
      await client.from('notifications').delete().in('id', ids);
    });
  }
}

export function setAiTurns(turns: AiTurn[]): void {
  store.setState({ aiTurns: turns.slice(-30) });
}

export function setLotActive(lotId: string, isActive: boolean): void {
  store.setState({
    lots: store.state.lots.map((lot) =>
      lot.id === lotId ? { ...lot, is_active: isActive } : lot,
    ),
  });
  if (supabase) {
    void runRemote(async (client) => {
      await client.from('lots').update({ is_active: isActive }).eq('id', lotId);
    });
  }
}

/* ------------------------------ Grupos / fórum ------------------------------ */

export function groupMemberCount(groupId: string): number {
  return store.state.groupMembers.filter((member) => member.group_id === groupId).length;
}

export function isGroupMember(groupId: string, profileId: string = store.state.me.id): boolean {
  return store.state.groupMembers.some(
    (member) => member.group_id === groupId && member.profile_id === profileId,
  );
}

/** Cria um tópico do fórum (título + corpo + tag + foto opcional). */
export function createGroupTopic(input: {
  groupId: string;
  title: string;
  body: string;
  category: GroupCategory;
  photoUrl?: string;
}): ActionResult & { topic?: GroupTopic } {
  const me = store.state.me;
  const handle = normalizeHandle(me.handle);
  if (!handle) return { ok: false, error: 'Defina seu @usuario para publicar no fórum.' };
  if (!isGroupMember(input.groupId)) {
    return { ok: false, error: 'Entre no grupo para criar um tópico.' };
  }
  const title = input.title.trim();
  if (title.length < 5) return { ok: false, error: 'Título do tópico precisa de 5 caracteres.' };
  const body = input.body.trim().slice(0, 2000);
  if (body.length < 10) return { ok: false, error: 'Escreva ao menos 10 caracteres no tópico.' };

  const topic: GroupTopic = {
    id: uid('topic'),
    group_id: input.groupId,
    title,
    body,
    category: input.category,
    photo_url: input.photoUrl,
    author_profile_id: me.id,
    author_handle: handle,
    created_at: nowIso(),
  };
  store.setState({ groupTopics: [topic, ...store.state.groupTopics] });
  if (supabase) {
    void runRemote(async (client, uidValue) => {
      await client.from('group_topics').insert({
        id: topic.id,
        group_id: topic.group_id,
        title: topic.title,
        body: topic.body,
        category: topic.category,
        photo_url: topic.photo_url ?? null,
        author_profile_id: uidValue,
        author_handle: handle,
      });
    });
  }
  return { ok: true, topic };
}

export function addTopicReply(topicId: string, body: string): ActionResult & { reply?: GroupReply } {
  const me = store.state.me;
  const handle = normalizeHandle(me.handle);
  if (!handle) return { ok: false, error: 'Defina seu @usuario para responder.' };
  const topic = store.state.groupTopics.find((item) => item.id === topicId);
  if (!topic) return { ok: false, error: 'Tópico não encontrado.' };
  if (!isGroupMember(topic.group_id)) {
    return { ok: false, error: 'Entre no grupo para responder.' };
  }
  const clean = body.trim().slice(0, 1200);
  if (clean.length < 2) return { ok: false, error: 'Escreva uma resposta.' };

  const reply: GroupReply = {
    id: uid('reply'),
    topic_id: topicId,
    body: clean,
    author_profile_id: me.id,
    author_handle: handle,
    created_at: nowIso(),
  };
  store.setState({ groupReplies: [...store.state.groupReplies, reply] });
  if (supabase) {
    void runRemote(async (client, uidValue) => {
      await client.from('group_replies').insert({
        id: reply.id,
        topic_id: reply.topic_id,
        body: reply.body,
        author_profile_id: uidValue,
        author_handle: handle,
      });
    });
  }
  return { ok: true, reply };
}

/** Grupos em que o usuário entrou (contador do perfil). */
export function myGroups(): CommunityGroup[] {
  const ids = new Set(
    store.state.groupMembers
      .filter((member) => member.profile_id === store.state.me.id)
      .map((member) => member.group_id),
  );
  return store.state.groups.filter((group) => ids.has(group.id));
}

export function topicsForGroup(groupId: string): GroupTopic[] {
  return store.state.groupTopics
    .filter((topic) => topic.group_id === groupId)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export function repliesForTopic(topicId: string): GroupReply[] {
  return store.state.groupReplies
    .filter((reply) => reply.topic_id === topicId)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
}

export function findGroup(groupId?: string): CommunityGroup | undefined {
  return store.state.groups.find((group) => group.id === groupId);
}

/** Rótulo do grupo para listas (categoria + visibilidade). */
export function groupSubtitle(group: CommunityGroup): string {
  return `${groupCategoryLabel(group.category)} • ${
    group.visibility === 'publico' ? 'público' : 'privado'
  }`;
}

export function countLiveAuctions(lots: Lot[]): number {
  return lots.filter((lot) => lot.auction_status === 'live' && lot.is_active).length;
}

/** Cria um grupo (comunidade gratuita: sem plano, sem cobrança). */
export function createGroup(input: {
  name: string;
  description: string;
  category: GroupCategory;
  visibility: GroupVisibility;
}): ActionResult & { group?: CommunityGroup } {
  const me = store.state.me;
  const handle = normalizeHandle(me.handle);
  if (!handle) {
    return { ok: false, error: 'Defina seu @usuario no perfil antes de criar um grupo.' };
  }
  const name = input.name.trim();
  if (name.length < 3) return { ok: false, error: 'Nome do grupo precisa de 3 caracteres.' };
  const description = input.description.trim().slice(0, 280);
  if (description.length < 10) {
    return { ok: false, error: 'Descreva o grupo em pelo menos 10 caracteres.' };
  }

  const group: CommunityGroup = {
    id: uid('group'),
    name,
    description,
    category: input.category,
    visibility: input.visibility,
    owner_profile_id: me.id,
    owner_handle: handle,
    created_at: nowIso(),
  };
  const member: GroupMember = {
    group_id: group.id,
    profile_id: me.id,
    handle,
    joined_at: group.created_at,
  };
  store.setState({
    groups: [group, ...store.state.groups],
    groupMembers: [...store.state.groupMembers, member],
  });

  if (supabase) {
    void runRemote(async (client, uidValue) => {
      await client.from('groups').insert({
        id: group.id,
        name: group.name,
        description: group.description,
        category: group.category,
        visibility: group.visibility,
        owner_profile_id: uidValue,
        owner_handle: group.owner_handle,
      });
      await client
        .from('group_members')
        .insert({ group_id: group.id, profile_id: uidValue, handle });
    });
  }
  return { ok: true, group };
}

export function setGroupMembership(groupId: string, join: boolean): ActionResult {
  const me = store.state.me;
  const handle = normalizeHandle(me.handle);
  if (!handle) {
    return { ok: false, error: 'Defina seu @usuario no perfil para entrar em grupos.' };
  }
  const others = store.state.groupMembers.filter(
    (member) => !(member.group_id === groupId && member.profile_id === me.id),
  );

  if (!join) {
    store.setState({ groupMembers: others });
    if (supabase) {
      void runRemote(async (client, uidValue) => {
        await client
          .from('group_members')
          .delete()
          .eq('group_id', groupId)
          .eq('profile_id', uidValue);
      });
    }
    return { ok: true };
  }

  const member: GroupMember = {
    group_id: groupId,
    profile_id: me.id,
    handle,
    joined_at: nowIso(),
  };
  store.setState({ groupMembers: [...others, member] });
  if (supabase) {
    void runRemote(async (client, uidValue) => {
      await client
        .from('group_members')
        .insert({ group_id: groupId, profile_id: uidValue, handle });
    });
  }
  return { ok: true };
}

/** Resultado padronizado das ações de conta/comunidade (para toast/erro na UI). */
export interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Salva a conta validando @handle único e e-mail. O WhatsApp é normalizado e
 * continua write-only na UI (nunca é impresso na tela).
 */
export function saveAccount(patch: Partial<Profile>): ActionResult {
  const me = store.state.me;
  const handle = patch.handle === undefined ? normalizeHandle(me.handle) : normalizeHandle(patch.handle);
  if (patch.handle !== undefined && !handle) {
    return { ok: false, error: 'Escolha um @usuario (3–24 caracteres).' };
  }
  if (handle && !isValidHandle(handle)) {
    return { ok: false, error: '@usuario inválido: use minúsculas, números, ponto ou underline (3–24).' };
  }
  if (handle && handleInUse(handle, store.state.profiles, me.id)) {
    return { ok: false, error: `@${handle} já está em uso.` };
  }
  const email = (patch.email ?? me.email ?? '').trim().toLowerCase();
  if (email && !isValidEmail(email)) {
    return { ok: false, error: 'Informe um e-mail válido.' };
  }
  const instagram = patch.instagram === undefined ? me.instagram : normalizeInstagram(patch.instagram);
  const links = (patch.links ?? me.links ?? [])
    .map((link) => normalizeLink(link))
    .filter((link): link is string => Boolean(link))
    .slice(0, 5);

  updateProfile({
    ...patch,
    handle,
    email,
    instagram,
    links,
  });
  return { ok: true };
}

/** Mínimo de caracteres de senha exigido no cadastro (Supabase Auth). */
export const MIN_PASSWORD_LENGTH = 8;

/** O que voltou do cadastro/login por e-mail. */
export interface AuthActionResult extends ActionResult {
  /** Conta criada, mas o e-mail ainda precisa ser confirmado pelo link. */
  needsConfirmation?: boolean;
}

/** URL de retorno do e-mail (link mágico / confirmação de cadastro). */
export function authRedirectUrl(): string {
  return `${window.location.origin}/perfil`;
}

/**
 * Senha fraca = menos de 8 caracteres, só dígitos ou só letras, ou sequência
 * óbvia. Devolve o motivo (PT-BR) ou null quando passa.
 */
export function passwordProblem(password: string): string | null {
  const value = password ?? '';
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return 'A senha precisa misturar letras e números.';
  }
  if (/^(?:senha|password|12345678|generico)\b/i.test(value)) {
    return 'Senha muito previsível. Escolha outra.';
  }
  return null;
}

/**
 * Cadastro com e-mail + senha (`signUp`).
 *
 * Com "Confirm auth" ligado no Supabase, `data.session` volta `null` e nada é
 * marcado como confirmado — o usuário vê o aviso "pendente de confirmação" até
 * abrir o link enviado para `emailRedirectTo` (`/perfil`).
 * Sem Supabase configurado, ativa a sessão local (modo catálogo) e mantém o
 * comportamento anterior.
 */
export async function signUpWithPassword(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const clean = email.trim().toLowerCase();
  if (!isValidEmail(clean)) return { ok: false, error: 'Informe um e-mail válido.' };
  const problem = passwordProblem(password);
  if (problem) return { ok: false, error: problem };

  if (!supabase) {
    store.setState({ me: { ...store.state.me, email: clean } });
    return { ok: true };
  }

  const { data, error } = await supabase.auth.signUp({
    email: clean,
    password,
    options: { emailRedirectTo: authRedirectUrl() },
  });
  if (error) return { ok: false, error: error.message };

  // Já existe conta com esse e-mail (o Supabase não acusa erro por segurança).
  if (data.user?.identities?.length === 0) {
    return { ok: false, error: 'Este e-mail já tem cadastro. Entre com a senha ou o link de acesso.' };
  }

  if (!data.session) {
    // E-mail ainda não confirmado: NÃO gravamos me.email.
    return { ok: true, needsConfirmation: true };
  }
  store.setState({ me: { ...store.state.me, email: clean }, authUserId: data.session.user.id });
  return { ok: true, needsConfirmation: false };
}

/** Login com e-mail + senha (`signInWithPassword`). */
export async function signInWithPassword(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const clean = email.trim().toLowerCase();
  if (!isValidEmail(clean)) return { ok: false, error: 'Informe um e-mail válido.' };
  if (!password) return { ok: false, error: 'Digite sua senha.' };
  if (!supabase) return { ok: false, error: 'Entre com o link de e-mail neste dispositivo.' };

  const { data, error } = await supabase.auth.signInWithPassword({ email: clean, password });
  if (error) {
    const message = /email_not_confirmed/i.test(error.message)
      ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
      : /invalid_credentials/i.test(error.message)
        ? 'E-mail ou senha incorretos.'
        : error.message;
    return { ok: false, error: message };
  }
  resetAuthCache();
  store.setState({
    me: { ...store.state.me, email: clean },
    authUserId: data.session?.user.id ?? null,
  });
  return { ok: true };
}

/**
 * Alternativa sem senha: link mágico por e-mail (`signInWithOtp`).
 * Também NÃO marca o e-mail como confirmado — só o clique no link cria a sessão.
 * Sem Supabase configurado ativa a sessão local (modo catálogo).
 */
export async function signInWithEmail(email: string): Promise<AuthActionResult> {
  const clean = email.trim().toLowerCase();
  if (!isValidEmail(clean)) return { ok: false, error: 'Informe um e-mail válido.' };
  if (supabase) {
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: authRedirectUrl() },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, needsConfirmation: true };
  }
  store.setState({ me: { ...store.state.me, email: clean } });
  return { ok: true, needsConfirmation: false };
}

/**
 * Sai da conta: encerra a sessão no Supabase, limpa o e-mail local, zera o
 * `authUserId` do estado e o cache de UID (senão `runRemote` continuaria
 * Gravando com o uid do usuário que acabou de sair).
 */
export function signOutAccount(): void {
  if (supabase) void supabase.auth.signOut().catch(() => undefined);
  resetAuthCache();
  store.setState({
    me: { ...store.state.me, email: '' },
    authUserId: null,
  });
}

/** Conexões do usuário (ids de perfis). */
export function myConnections(): string[] {
  return store.state.connections[store.state.me.id] ?? [];
}

export function connectProfile(target: Profile): ActionResult {
  const me = store.state.me;
  if (!me.handle) return { ok: false, error: 'Defina seu @usuario antes de conectar.' };
  if (target.id === me.id) return { ok: false, error: 'Você não pode conectar o próprio perfil.' };
  const current = myConnections();
  if (current.includes(target.id)) return { ok: true };

  const connections = {
    ...store.state.connections,
    [me.id]: [...current, target.id],
    [target.id]: Array.from(new Set([...(store.state.connections[target.id] ?? []), me.id])),
  };
  store.setState({ connections });

  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('connections').insert([
        { profile_id: uid, target_profile_id: target.id },
        { profile_id: target.id, target_profile_id: uid },
      ]);
    });
  }
  return { ok: true };
}

export function connectByHandle(raw: string): ActionResult {
  const handle = normalizeHandle(raw);
  if (!handle) return { ok: false, error: 'Informe o @usuario.' };
  if (handle === normalizeHandle(store.state.me.handle)) {
    return { ok: false, error: 'Esse é o seu próprio @usuario.' };
  }
  const target = store.state.profiles.find(
    (profile) => normalizeHandle(profile.handle) === handle,
  );
  if (!target) return { ok: false, error: `Nenhum perfil com @${handle}.` };
  return connectProfile(target);
}

export function disconnectProfile(targetId: string): ActionResult {
  const me = store.state.me;
  const connections = {
    ...store.state.connections,
    [me.id]: myConnections().filter((id) => id !== targetId),
    [targetId]: (store.state.connections[targetId] ?? []).filter((id) => id !== me.id),
  };
  store.setState({ connections });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client
        .from('connections')
        .delete()
        .or(
          `and(profile_id.eq.${uid},target_profile_id.eq.${targetId}),and(profile_id.eq.${targetId},target_profile_id.eq.${uid})`,
        );
    });
  }
  return { ok: true };
}

/* --------------------------- Sugestões de conexão --------------------------- */

/**
 * Sugestões ranqueadas localmente: tags do Produtor Rural em comum + sinergia
 * de cadeia + mesma praça/país. Funciona offline e sem a migration da RPC.
 */
export function localProfileSuggestions(limit = 8): ProfileSuggestion[] {
  return rankSuggestions(store.state.me, store.state.profiles, myConnections(), limit);
}

/**
 * Busca as sugestões na RPC `suggest_profiles` (migration 20261227). Devolve
 * `null` quando não há Supabase, sessão ou a função ainda não existe — a UI cai
 * no ranqueamento local (`localProfileSuggestions`).
 */
export async function fetchSuggestedProfiles(limit = 8): Promise<ProfileSuggestion[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('suggest_profiles', {
      p_limit: Math.max(limit, 12),
    });
    if (error || !Array.isArray(data)) return null;
    const me = store.state.me;
    const byId = new Map(store.state.profiles.map((profile) => [profile.id, profile]));
    const rows = data as { profile_id?: string; score?: number; shared_tags?: string[] }[];
    const suggestions: ProfileSuggestion[] = [];
    for (const row of rows) {
      const profile = row.profile_id ? byId.get(row.profile_id) : undefined;
      if (!profile) continue;
      suggestions.push({
        profile,
        score: Number(row.score ?? 0),
        shared: row.shared_tags ?? [],
        // O selo curto usa o mesmo helper do ranqueamento local ("Nelore · RIP · MS").
        reason: suggestionReason(me, profile),
      });
      if (suggestions.length >= limit) break;
    }
    return suggestions.length ? suggestions : null;
  } catch {
    return null;
  }
}

/** Visitas ao meu perfil (linhas de `profile_views` já decoradas na UI). */
export function myProfileViews(): ProfileView[] {
  return store.state.profileViews;
}

/**
 * Registra uma visita ao perfil de outra pessoa (`profile_views`).
 *
 * Regras (todas no cliente E no banco):
 *  - anônimo: não conta nada — a leitura pública continua funcionando;
 *  - dono visitando o próprio perfil: não conta;
 *  - uma vez por sessão do navegador (`sessionStorage`), então recarregar a
 *    página não infla o contador;
 *  - o incremento é atômico na RPC `increment_profile_view`, onde o visitante
 *    sai de `auth.uid()` (o cliente não escolhe quem é o visitante).
 */
export async function recordProfileView(profileId: string): Promise<boolean> {
  const viewerId = store.state.authUserId;
  if (!profileId || !shouldCountView({ viewerId, profileId })) return false;
  markCountedThisSession(profileId);
  if (!supabase) return false;
  const { error } = await supabase.rpc('increment_profile_view', {
    p_profile_id: profileId,
  });
  return !error;
}
