-- ============================================================================
-- Arroboi — schema binacional BR/PY (PostgreSQL / Supabase)
-- Aplique este arquivo antes de database/seed.sql.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- PROFILES
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  type text not null default 'produtor' check (type in ('produtor', 'comprador', 'corretor', 'leiloeira')),
  country_code text not null check (country_code in ('BR', 'PY')),
  state text not null default '',
  city text not null default '',
  farm_name text,
  whatsapp text,
  avatar_seed text not null default gen_random_uuid()::text,
  bio text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- LOTS (BR + PY)
-- ---------------------------------------------------------------------------
create table if not exists public.lots (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  description text not null default '',
  category text not null check (category in (
    'bezerro', 'desmama', 'boi_gordo', 'novilho', 'novilha',
    'vaca_invernada', 'touro_po', 'touro', 'matriz', 'semen',
    'leite', 'confinamento', 'pequeno_lote'
  )),
  category_label text not null,
  breed text not null default 'Nelore',
  sex text not null default 'misto' check (sex in ('macho', 'femea', 'misto')),
  quantity integer not null check (quantity between 1 and 100000),
  avg_weight_kg numeric(8, 2) not null check (avg_weight_kg > 0),
  age_months integer not null default 12 check (age_months between 1 and 240),
  price numeric(16, 2) not null check (price > 0),
  price_unit text not null default 'cabeca' check (price_unit in ('cabeca', 'arroba', 'dose', 'partida')),
  currency text not null check (currency in ('BRL', 'USD', 'PYG')),
  price_brl_est numeric(16, 2) not null check (price_brl_est > 0),
  country_code text not null check (country_code in ('BR', 'PY')),
  state text not null,
  city text not null,
  region text,
  lat double precision,
  lng double precision,
  farm_name text,
  source_type text not null check (source_type in ('leilao', 'venda_direta')),
  origin text not null default 'seed_demo',
  auction_house text,
  lot_number text,
  auction_status text check (auction_status in ('live', 'upcoming', 'closed')),
  next_lot_minutes integer,
  media_urls text[] not null default '{}',
  video_url text,
  live_url text,
  genetic_type text check (genetic_type in ('touro', 'matriz', 'semen')),
  registration text,
  reproductive_status text check (reproductive_status in ('vazia', 'prenhe', 'parida')),
  dg_note text,
  semen_bull text,
  semen_type text check (semen_type in ('convencional', 'sexado')),
  semen_doses integer,
  semen_shipping boolean not null default false,
  health_notes text not null default '',
  is_featured boolean not null default false,
  featured_until timestamptz,
  is_sponsored boolean not null default false,
  sponsor_tier text check (sponsor_tier in ('bronze', 'prata', 'ouro')),
  views_count integer not null default 0,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  owner_profile_id text,
  owner_name text not null default 'Anunciante Arroboi',
  whatsapp text,
  freight_brl_per_head numeric(10, 2),
  is_active boolean not null default true,
  missing_runs integer not null default 0,
  source_hash text not null unique,
  raw_source_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists lots_feed_idx
  on public.lots (is_active, is_featured desc, auction_status, created_at desc);
create index if not exists lots_country_idx
  on public.lots (country_code, state, city, is_active);
create index if not exists lots_price_idx on public.lots (price_brl_est);
create index if not exists lots_geo_idx on public.lots (lat, lng);
create index if not exists lots_title_trgm_idx on public.lots using gin (title gin_trgm_ops);
create index if not exists lots_city_trgm_idx on public.lots using gin (city gin_trgm_ops);
create index if not exists lots_category_idx on public.lots (category, country_code);
create index if not exists lots_genetic_idx on public.lots (genetic_type, reproductive_status);

-- ---------------------------------------------------------------------------
-- ENGAGEMENT
-- ---------------------------------------------------------------------------
create table if not exists public.lot_likes (
  id uuid primary key default gen_random_uuid(),
  lot_id text not null references public.lots (id) on delete cascade,
  profile_id text,
  session_id text not null default 'anon',
  created_at timestamptz not null default now(),
  unique (lot_id, session_id)
);

create table if not exists public.lot_comments (
  id text primary key default gen_random_uuid()::text,
  lot_id text not null references public.lots (id) on delete cascade,
  author_id text,
  author_name text not null default 'Visitante',
  author_country text not null default 'BR' check (author_country in ('BR', 'PY')),
  body text not null check (char_length(body) between 1 and 480),
  reports integer not null default 0,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists lot_comments_lot_idx on public.lot_comments (lot_id, created_at desc);

create table if not exists public.lot_views (
  lot_id text not null references public.lots (id) on delete cascade,
  view_day date not null,
  session_id text not null,
  created_at timestamptz not null default now(),
  primary key (lot_id, view_day, session_id)
);

-- ---------------------------------------------------------------------------
-- CHAT POR LOTE
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id text primary key default gen_random_uuid()::text,
  lot_id text not null references public.lots (id) on delete cascade,
  participant_id text,
  participant_name text not null,
  participant_country text not null default 'BR' check (participant_country in ('BR', 'PY')),
  buyer_id text,
  last_message text not null default '',
  last_message_at timestamptz not null default now(),
  unread integer not null default 0,
  blocked boolean not null default false,
  reported boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id text primary key default gen_random_uuid()::text,
  conversation_id text not null references public.conversations (id) on delete cascade,
  sender_id text not null,
  sender_name text not null,
  body text not null check (char_length(body) between 1 and 1000),
  kind text not null default 'text' check (kind in ('text', 'quick_reply', 'system')),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- PREÇOS, PROPAGANDA, ALERTAS, LEADS, INGESTÃO
-- ---------------------------------------------------------------------------
create table if not exists public.price_history (
  id text primary key default gen_random_uuid()::text,
  country_code text not null check (country_code in ('BR', 'PY')),
  state text not null,
  category text not null,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  avg_price_brl numeric(14, 2) not null,
  avg_price_local numeric(14, 2) not null,
  currency text not null check (currency in ('BRL', 'USD', 'PYG')),
  sample_size integer not null default 0,
  unique (country_code, state, category, month)
);

create table if not exists public.ad_banners (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  description text not null default '',
  cta text not null default 'Saiba mais',
  href text not null default '/comercial',
  advertiser text not null,
  category text not null check (category in ('leiloeira', 'frete', 'nutricao', 'banco', 'seguro', 'consignataria')),
  country_code text not null default 'ALL' check (country_code in ('BR', 'PY', 'ALL')),
  is_active boolean not null default true,
  sponsor_tier text not null default 'prata' check (sponsor_tier in ('bronze', 'prata', 'ouro')),
  impressions integer not null default 0,
  clicks integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.lead_events (
  id uuid primary key default gen_random_uuid(),
  lot_id text references public.lots (id) on delete set null,
  banner_id text references public.ad_banners (id) on delete set null,
  profile_id text,
  event_type text not null check (event_type in (
    'whatsapp_click', 'broadcast_click', 'chat_started', 'ai_consult',
    'banner_impression', 'banner_click', 'lot_view', 'bid_intent', 'install_prompt',
    'commercial_interest', 'boost_interest'
  )),
  country_code text check (country_code in ('BR', 'PY')),
  created_at timestamptz not null default now()
);

create index if not exists lead_events_type_idx on public.lead_events (event_type, created_at desc);

create table if not exists public.alerts (
  id text primary key default gen_random_uuid()::text,
  profile_id text,
  label text not null,
  query text not null default '',
  country_code text not null default 'ALL' check (country_code in ('BR', 'PY', 'ALL')),
  state text,
  radius_km integer,
  category text,
  max_price numeric(14, 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  profile_id text not null,
  title text not null,
  body text not null default '',
  kind text not null default 'system' check (kind in ('auction', 'price', 'message', 'system')),
  lot_id text references public.lots (id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_profile_idx on public.notifications (profile_id, created_at desc);

create table if not exists public.pix_charges (
  id text primary key,
  profile_id text not null,
  plan_id text not null,
  lot_id text references public.lots (id) on delete set null,
  amount_brl numeric(14, 2) not null check (amount_brl > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  mode text not null default 'production' check (mode in ('production', 'sandbox')),
  provider text not null default 'mercadopago',
  provider_payment_id text,
  qr_code text,
  qr_code_base64 text,
  ticket_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists pix_charges_profile_idx on public.pix_charges (profile_id, created_at desc);

create table if not exists public.ingestion_runs (
  id text primary key default gen_random_uuid()::text,
  connector_name text not null,
  country_code text not null check (country_code in ('BR', 'PY')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_found integer not null default 0,
  items_inserted integer not null default 0,
  items_updated integer not null default 0,
  errors_count integer not null default 0,
  status text not null default 'running' check (status in ('running', 'success', 'partial', 'failed')),
  notes text
);

create index if not exists ingestion_runs_started_idx on public.ingestion_runs (started_at desc);

-- ---------------------------------------------------------------------------
-- NOTÍCIAS DA PECUÁRIA (conteúdo local/demo até ligar fonte real)
-- ---------------------------------------------------------------------------
create table if not exists public.news (
  id text primary key,
  slug text not null unique,
  title text not null,
  summary text not null,
  theme text not null check (theme in ('mercado', 'genetica', 'sanidade', 'leiloes', 'pracas', 'clima', 'leite', 'tecnologia')),
  country_code text not null default 'ALL' check (country_code in ('BR', 'PY', 'ALL')),
  source_name text not null,
  source_url text,
  published_at timestamptz not null default now(),
  reading_minutes integer not null default 2,
  body text not null default '',
  is_demo boolean not null default true
);

create index if not exists news_published_idx on public.news (published_at desc);
create index if not exists news_slug_idx on public.news (slug);

-- ============================================================================
-- FUNÇÕES E TRIGGERS
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists lots_updated_at on public.lots;
create trigger lots_updated_at
  before update on public.lots
  for each row execute function public.set_updated_at();

-- Contadores reais de curtidas e comentários
create or replace function public.refresh_lot_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target text;
begin
  if tg_op = 'DELETE' then
    target := old.lot_id;
  else
    target := new.lot_id;
  end if;

  update public.lots
     set likes_count = (select count(*) from public.lot_likes where lot_id = target)
   where id = target;
  return null;
end;
$$;

drop trigger if exists lot_likes_count_ins on public.lot_likes;
create trigger lot_likes_count_ins
  after insert or delete on public.lot_likes
  for each row execute function public.refresh_lot_like_count();

create or replace function public.refresh_lot_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target text;
begin
  if tg_op = 'DELETE' then
    target := old.lot_id;
  else
    target := new.lot_id;
  end if;

  update public.lots
     set comments_count = (
       select count(*) from public.lot_comments where lot_id = target and not is_hidden
     )
   where id = target;
  return null;
end;
$$;

drop trigger if exists lot_comments_count_ins on public.lot_comments;
create trigger lot_comments_count_ins
  after insert or update or delete on public.lot_comments
  for each row execute function public.refresh_lot_comment_count();

-- Visualização deduplicada por sessão/dia
create or replace function public.increment_lot_view(
  p_lot_id text,
  p_day date,
  p_session text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted integer := 0;
  current_views integer;
begin
  insert into public.lot_views (lot_id, view_day, session_id)
  values (p_lot_id, p_day, coalesce(p_session, 'anon'))
  on conflict (lot_id, view_day, session_id) do nothing;

  get diagnostics inserted = row_count;

  if inserted > 0 then
    update public.lots set views_count = views_count + 1 where id = p_lot_id;
  end if;

  select views_count into current_views from public.lots where id = p_lot_id;
  return coalesce(current_views, 0);
end;
$$;

-- Média por praça/país/categoria (últimos 3 meses)
create or replace function public.get_region_average(
  p_country text default null,
  p_state text default null,
  p_category text default null
)
returns table (
  avg_price_brl numeric,
  avg_price_local numeric,
  currency text,
  samples integer,
  label text
)
language sql
stable
as $$
  with recent as (
    select *
      from public.price_history
     where (p_country is null or country_code = p_country)
       and (p_state is null or state = p_state)
       and (p_category is null or category = p_category)
     order by month desc
     limit 3
  )
  select
    round(coalesce(avg(r.avg_price_brl), 0))::numeric as avg_price_brl,
    round(coalesce(avg(r.avg_price_local), 0))::numeric as avg_price_local,
    coalesce(max(r.currency), 'BRL') as currency,
    coalesce(sum(r.sample_size), 0)::integer as samples,
    coalesce(p_state, 'Praça') || ' • ' || coalesce(p_category, 'geral') as label
  from recent r;
$$;

-- Busca binacional com raio opcional (haversine)
create or replace function public.search_lots(
  p_query text default null,
  p_country text default null,
  p_state text default null,
  p_city text default null,
  p_category text default null,
  p_max_price_brl numeric default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_km double precision default null,
  p_limit integer default 20
)
returns setof public.lots
language sql
stable
as $$
  select l.*
    from public.lots l
   where l.is_active
     and (p_country is null or l.country_code = p_country)
     and (p_state is null or l.state = p_state)
     and (p_city is null or l.city ilike '%' || p_city || '%')
     and (p_category is null or l.category = p_category)
     and (p_max_price_brl is null or l.price_brl_est <= p_max_price_brl)
     and (
       p_query is null or p_query = ''
       or l.title ilike '%' || p_query || '%'
       or l.breed ilike '%' || p_query || '%'
       or l.city ilike '%' || p_query || '%'
       or l.category_label ilike '%' || p_query || '%'
     )
     and (
       p_lat is null or p_lng is null or p_radius_km is null or
       (l.lat is not null and l.lng is not null and
        6371 * 2 * asin(sqrt(
          power(sin(radians(l.lat - p_lat) / 2), 2) +
          cos(radians(p_lat)) * cos(radians(l.lat)) *
          power(sin(radians(l.lng - p_lng) / 2), 2)
        )) <= p_radius_km
       )
     )
   order by l.is_featured desc, (l.auction_status = 'live') desc, l.created_at desc
   limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

-- Contabilização simples de impressões/cliques de banners
create or replace function public.increment_banner_event(p_banner_id text, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind = 'impression' then
    update public.ad_banners set impressions = impressions + 1 where id = p_banner_id;
  elsif p_kind = 'click' then
    update public.ad_banners set clicks = clicks + 1 where id = p_banner_id;
  end if;
end;
$$;

grant execute on function public.increment_lot_view(text, date, text) to anon, authenticated;
grant execute on function public.get_region_average(text, text, text) to anon, authenticated;
grant execute on function public.search_lots(text, text, text, text, text, numeric, double precision, double precision, double precision, integer) to anon, authenticated;
grant execute on function public.increment_banner_event(text, text) to anon, authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY
-- Vitrine pública; escrita, alertas, favoritos, perfil e chat exigem auth.uid().
-- A ingestão usa service_role (bypassa RLS) e nunca a anon key no frontend.
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.lots enable row level security;
alter table public.lot_likes enable row level security;
alter table public.lot_comments enable row level security;
alter table public.lot_views enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.price_history enable row level security;
alter table public.ad_banners enable row level security;
alter table public.lead_events enable row level security;
alter table public.alerts enable row level security;
alter table public.notifications enable row level security;
alter table public.pix_charges enable row level security;
alter table public.ingestion_runs enable row level security;
alter table public.news enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- Perfis: leitura pública; cada usuário edita apenas o próprio perfil.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_insert on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid()::text);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()::text) with check (id = auth.uid()::text);

-- Lotes: vitrine só ativos; dono autenticado vê/edita os seus.
drop policy if exists lots_read on public.lots;
drop policy if exists lots_owner_read on public.lots;
drop policy if exists lots_insert on public.lots;
drop policy if exists lots_update on public.lots;
create policy lots_read on public.lots for select using (is_active = true);
create policy lots_owner_read on public.lots for select to authenticated
  using (owner_profile_id = auth.uid()::text);
create policy lots_insert on public.lots for insert to authenticated
  with check (owner_profile_id = auth.uid()::text);
create policy lots_update on public.lots for update to authenticated
  using (owner_profile_id = auth.uid()::text)
  with check (owner_profile_id = auth.uid()::text);

-- Favoritos: cada usuário lê/escreve apenas os próprios likes.
drop policy if exists likes_read on public.lot_likes;
drop policy if exists likes_insert on public.lot_likes;
drop policy if exists likes_delete on public.lot_likes;
create policy likes_read on public.lot_likes for select to authenticated
  using (profile_id = auth.uid()::text);
create policy likes_insert on public.lot_likes for insert to authenticated
  with check (profile_id = auth.uid()::text);
create policy likes_delete on public.lot_likes for delete to authenticated
  using (profile_id = auth.uid()::text);

-- Comentários: leitura pública dos visíveis; escrita autenticada.
drop policy if exists comments_read on public.lot_comments;
drop policy if exists comments_insert on public.lot_comments;
drop policy if exists comments_update on public.lot_comments;
create policy comments_read on public.lot_comments for select using (not is_hidden);
create policy comments_insert on public.lot_comments for insert to authenticated
  with check (author_id = auth.uid()::text and char_length(body) between 3 and 480);
create policy comments_update on public.lot_comments for update to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- Conversas: somente comprador e vendedor autenticados.
drop policy if exists conversations_read on public.conversations;
drop policy if exists conversations_insert on public.conversations;
drop policy if exists conversations_update on public.conversations;
create policy conversations_read on public.conversations for select to authenticated
  using (buyer_id = auth.uid()::text or participant_id = auth.uid()::text);
create policy conversations_insert on public.conversations for insert to authenticated
  with check (buyer_id = auth.uid()::text);
create policy conversations_update on public.conversations for update to authenticated
  using (buyer_id = auth.uid()::text or participant_id = auth.uid()::text)
  with check (buyer_id = auth.uid()::text or participant_id = auth.uid()::text);

-- Mensagens: somente participantes da conversa.
drop policy if exists messages_read on public.messages;
drop policy if exists messages_insert on public.messages;
create policy messages_read on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
       where c.id = messages.conversation_id
         and (c.buyer_id = auth.uid()::text or c.participant_id = auth.uid()::text)
    )
  );
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()::text
    and exists (
      select 1 from public.conversations c
       where c.id = messages.conversation_id
         and (c.buyer_id = auth.uid()::text or c.participant_id = auth.uid()::text)
    )
  );

-- Banners e histórico: leitura pública.
drop policy if exists banners_read on public.ad_banners;
create policy banners_read on public.ad_banners for select using (is_active);
drop policy if exists prices_read on public.price_history;
create policy prices_read on public.price_history for select using (true);

-- Leads: telemetria autenticada; leitura só admin.
drop policy if exists leads_insert on public.lead_events;
drop policy if exists leads_read on public.lead_events;
drop policy if exists leads_read_admin on public.lead_events;
create policy leads_insert on public.lead_events for insert to authenticated
  with check (profile_id = auth.uid()::text);
create policy leads_read_admin on public.lead_events for select to authenticated
  using (public.is_admin());

-- Alertas: cada usuário gerencia os próprios.
drop policy if exists alerts_read on public.alerts;
drop policy if exists alerts_insert on public.alerts;
drop policy if exists alerts_update on public.alerts;
drop policy if exists alerts_delete on public.alerts;
create policy alerts_read on public.alerts for select to authenticated
  using (profile_id = auth.uid()::text);
create policy alerts_insert on public.alerts for insert to authenticated
  with check (profile_id = auth.uid()::text);
create policy alerts_update on public.alerts for update to authenticated
  using (profile_id = auth.uid()::text) with check (profile_id = auth.uid()::text);
create policy alerts_delete on public.alerts for delete to authenticated
  using (profile_id = auth.uid()::text);

-- Notificações do sino: cada usuário lê/edita as próprias; o backend grava via service_role.
drop policy if exists notifications_read on public.notifications;
drop policy if exists notifications_update on public.notifications;
create policy notifications_read on public.notifications for select to authenticated
  using (profile_id = auth.uid()::text);
create policy notifications_update on public.notifications for update to authenticated
  using (profile_id = auth.uid()::text) with check (profile_id = auth.uid()::text);

-- Pix: o usuário só vê as próprias cobranças; criação/confirmação é do backend.
drop policy if exists pix_charges_read on public.pix_charges;
create policy pix_charges_read on public.pix_charges for select to authenticated
  using (profile_id = auth.uid()::text);

-- Ingestão: diagnóstico apenas para admin.
drop policy if exists runs_read on public.ingestion_runs;
drop policy if exists runs_read_admin on public.ingestion_runs;
create policy runs_read_admin on public.ingestion_runs for select to authenticated
  using (public.is_admin());

-- Notícias: leitura pública.
drop policy if exists news_read on public.news;
create policy news_read on public.news for select using (true);

-- Views: escrita exclusivamente pela função SECURITY DEFINER increment_lot_view.
drop policy if exists views_read on public.lot_views;

-- ============================================================================
-- STORAGE (fotos reais dos lotes)
-- Bucket público para leitura; upload/delete autenticado na pasta do próprio UID.
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lot-media',
  'lot-media',
  true,
  8388608,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists lot_media_public_read on storage.objects;
drop policy if exists lot_media_auth_insert on storage.objects;
drop policy if exists lot_media_auth_update on storage.objects;
drop policy if exists lot_media_auth_delete on storage.objects;

create policy lot_media_public_read on storage.objects for select
  using (bucket_id = 'lot-media');
create policy lot_media_auth_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lot-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy lot_media_auth_update on storage.objects for update to authenticated
  using (
    bucket_id = 'lot-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy lot_media_auth_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'lot-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- REALTIME (presence + novos lotes/mensagens)
-- ============================================================================
do $$
begin
  begin
    alter publication supabase_realtime add table public.lots;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.lot_comments;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then null; when undefined_object then null;
  end;
end;
$$;

-- Fim do schema.
