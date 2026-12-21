import type {
  Alert,
  AppNotification,
  Conversation,
  CountryCode,
  LeadEventType,
  LocationFilter,
  Lot,
  LotCategory,
  LotComment,
  Message,
  Profile,
} from '../types';
import { store, type NewLotInput, type ThemeMode } from './store';
import { runRemote, supabase } from './supabase';
import { toBrl } from './format';
import type { AiTurn } from './ai';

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
  const lot: Lot = {
    id: uid('lot'),
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    category_label: input.categoryLabel,
    breed: input.breed,
    sex: input.sex,
    quantity: input.quantity,
    avg_weight_kg: input.avgWeightKg,
    age_months: input.ageMonths,
    price: input.price,
    price_unit: input.priceUnit,
    currency: input.currency,
    price_brl_est: toBrl(input.price, input.currency),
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
    whatsapp: input.whatsapp || me.whatsapp,
    freight_brl_per_head: 18,
    created_at: nowIso(),
    last_seen_at: nowIso(),
    is_active: true,
    source_hash: `usuario:${uid('src')}`,
    raw_source_url: 'https://arroboi.app/anuncio',
    live_url: input.liveUrl,
    genetic_type: input.geneticType,
    registration: input.registration,
    reproductive_status: input.reproductiveStatus,
    dg_note: input.dgNote,
    semen_bull: input.semenBull,
    semen_type: input.semenType,
    semen_doses: input.semenDoses,
    semen_shipping: input.semenShipping,
  };
  store.setState({ lots: [lot, ...store.state.lots] });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('lots').insert({ ...lotToRow(lot), owner_profile_id: uid });
    });
  }
  return lot;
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
  const me = { ...store.state.me, ...patch };
  const profiles = store.state.profiles.some((p) => p.id === me.id)
    ? store.state.profiles.map((p) => (p.id === me.id ? me : p))
    : [me, ...store.state.profiles];
  store.setState({ me, profiles });
  if (supabase) {
    void runRemote(async (client, uid) => {
      await client.from('profiles').upsert(
        {
          id: uid,
          name: me.name,
          type: me.type,
          country_code: me.country_code,
          state: me.state,
          city: me.city,
          farm_name: me.farm_name,
          whatsapp: me.whatsapp,
          bio: me.bio,
        },
        { onConflict: 'id' },
      );
    });
  }
}

export function setLocation(location: LocationFilter): void {
  store.setState({ location });
}

export function setTheme(theme: ThemeMode): void {
  store.setState({ theme });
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

export function sendMessage(
  conversationId: string,
  body: string,
  kind: Message['kind'] = 'text',
  persistRemote = true,
): Message | null {
  const clean = body.trim().slice(0, 600);
  if (!clean) return null;
  const me = store.state.me;
  const message: Message = {
    id: uid('msg'),
    conversation_id: conversationId,
    sender_id: me.id,
    sender_name: me.name,
    body: clean,
    created_at: nowIso(),
    kind,
  };
  const list = store.state.messages[conversationId] ?? [];
  const conversations = store.state.conversations.map((conversation) =>
    conversation.id === conversationId
      ? {
          ...conversation,
          last_message: clean,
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
      await client.from('messages').insert({
        id: message.id,
        conversation_id: conversationId,
        sender_id: uidValue,
        sender_name: me.name,
        body: clean,
        kind,
      });
      await client
        .from('conversations')
        .update({
          last_message: clean,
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
  store.setState({
    notifications: store.state.notifications.map((notification) => ({
      ...notification,
      read: true,
    })),
  });
}

export function setAiTurns(turns: AiTurn[]): void {
  store.setState({ aiTurns: turns.slice(-30) });
}

export function boostLot(lotId: string, days = 7): void {
  const featuredUntil = new Date(Date.now() + days * 86400000).toISOString();
  store.setState({
    lots: store.state.lots.map((lot) =>
      lot.id === lotId
        ? { ...lot, is_featured: true, featured_until: featuredUntil }
        : lot,
    ),
  });
  if (supabase) {
    void runRemote(async (client) => {
      await client
        .from('lots')
        .update({ is_featured: true, featured_until: featuredUntil })
        .eq('id', lotId);
    });
  }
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

export function countLiveAuctions(lots: Lot[]): number {
  return lots.filter((lot) => lot.auction_status === 'live').length;
}
