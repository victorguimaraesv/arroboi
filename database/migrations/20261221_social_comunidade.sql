-- Arroboi — conta do usuário + camada social/comunidade (21/12/2026)
-- 1) Perfil: @handle único, e-mail, Instagram, links e galeria de animais
-- 2) Conexões (amigos)
-- 3) Grupos + membros + fórum (tópicos e respostas) com RLS
--
-- Nada aqui é pago: a comunidade é gratuita e sem plano.

begin;

-- ---------------------------------------------------------------- perfil ----
alter table public.profiles
  add column if not exists handle text,
  add column if not exists email text,
  add column if not exists instagram text,
  add column if not exists links text[] not null default '{}',
  add column if not exists photos text[] not null default '{}';

create unique index if not exists profiles_handle_unique
  on public.profiles (lower(handle))
  where handle is not null and handle <> '';

alter table public.profiles drop constraint if exists profiles_handle_format;
alter table public.profiles
  add constraint profiles_handle_format
  check (handle is null or handle ~ '^[a-z0-9._]{3,24}$') not valid;

-- ------------------------------------------------------------ conexões -------
create table if not exists public.connections (
  profile_id text not null references public.profiles (id) on delete cascade,
  target_profile_id text not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, target_profile_id),
  check (profile_id <> target_profile_id)
);

create index if not exists connections_target_idx on public.connections (target_profile_id);

-- --------------------------------------------------------------- grupos -----
create table if not exists public.groups (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(name) between 3 and 80),
  description text not null default '' check (char_length(description) <= 280),
  category text not null check (category in
    ('nelore', 'guzera', 'leiloes', 'confinamento', 'transporte', 'fronteira', 'nutricao', 'geral')),
  visibility text not null default 'publico' check (visibility in ('publico', 'privado')),
  owner_profile_id text not null references public.profiles (id) on delete cascade,
  owner_handle text not null,
  created_at timestamptz not null default now()
);

create index if not exists groups_category_idx on public.groups (category, created_at desc);

create table if not exists public.group_members (
  group_id text not null references public.groups (id) on delete cascade,
  profile_id text not null references public.profiles (id) on delete cascade,
  handle text not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create index if not exists group_members_profile_idx on public.group_members (profile_id);

create table if not exists public.group_topics (
  id text primary key default gen_random_uuid()::text,
  group_id text not null references public.groups (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  body text not null check (char_length(body) between 10 and 2000),
  category text not null default 'geral',
  photo_url text,
  author_profile_id text not null references public.profiles (id) on delete cascade,
  author_handle text not null,
  created_at timestamptz not null default now()
);

create index if not exists group_topics_group_idx on public.group_topics (group_id, created_at desc);

create table if not exists public.group_replies (
  id text primary key default gen_random_uuid()::text,
  topic_id text not null references public.group_topics (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  author_profile_id text not null references public.profiles (id) on delete cascade,
  author_handle text not null,
  created_at timestamptz not null default now()
);

create index if not exists group_replies_topic_idx on public.group_replies (topic_id, created_at);

-- ------------------------------------------------------------------ RLS -----
alter table public.connections enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_topics enable row level security;
alter table public.group_replies enable row level security;

-- Conexões: cada usuário vê e administra as próprias.
drop policy if exists connections_read on public.connections;
drop policy if exists connections_insert on public.connections;
drop policy if exists connections_delete on public.connections;
create policy connections_read on public.connections for select to authenticated
  using (profile_id = auth.uid()::text or target_profile_id = auth.uid()::text);
create policy connections_insert on public.connections for insert to authenticated
  with check (profile_id = auth.uid()::text);
create policy connections_delete on public.connections for delete to authenticated
  using (profile_id = auth.uid()::text or target_profile_id = auth.uid()::text);

-- Grupos: leitura pública dos públicos, privados só para membros/dono.
drop policy if exists groups_read on public.groups;
drop policy if exists groups_insert on public.groups;
drop policy if exists groups_update on public.groups;
drop policy if exists groups_delete on public.groups;
create policy groups_read on public.groups for select to anon, authenticated
  using (
    visibility = 'publico'
    or owner_profile_id = auth.uid()::text
    or exists (
      select 1 from public.group_members m
      where m.group_id = groups.id and m.profile_id = auth.uid()::text
    )
  );
create policy groups_insert on public.groups for insert to authenticated
  with check (owner_profile_id = auth.uid()::text);
create policy groups_update on public.groups for update to authenticated
  using (owner_profile_id = auth.uid()::text)
  with check (owner_profile_id = auth.uid()::text);
create policy groups_delete on public.groups for delete to authenticated
  using (owner_profile_id = auth.uid()::text);

-- Membros: leitura aberta, entrada/saída só do próprio usuário.
drop policy if exists group_members_read on public.group_members;
drop policy if exists group_members_insert on public.group_members;
drop policy if exists group_members_delete on public.group_members;
create policy group_members_read on public.group_members for select to anon, authenticated
  using (true);
create policy group_members_insert on public.group_members for insert to authenticated
  with check (profile_id = auth.uid()::text);
create policy group_members_delete on public.group_members for delete to authenticated
  using (profile_id = auth.uid()::text);

-- Tópicos: leitura aberta; publicar exige ser membro do grupo.
drop policy if exists group_topics_read on public.group_topics;
drop policy if exists group_topics_insert on public.group_topics;
drop policy if exists group_topics_update on public.group_topics;
drop policy if exists group_topics_delete on public.group_topics;
create policy group_topics_read on public.group_topics for select to anon, authenticated
  using (true);
create policy group_topics_insert on public.group_topics for insert to authenticated
  with check (
    author_profile_id = auth.uid()::text
    and exists (
      select 1 from public.group_members m
      where m.group_id = group_topics.group_id and m.profile_id = auth.uid()::text
    )
  );
create policy group_topics_update on public.group_topics for update to authenticated
  using (author_profile_id = auth.uid()::text)
  with check (author_profile_id = auth.uid()::text);
create policy group_topics_delete on public.group_topics for delete to authenticated
  using (author_profile_id = auth.uid()::text);

-- Respostas: leitura aberta; responder exige ser membro do grupo do tópico.
drop policy if exists group_replies_read on public.group_replies;
drop policy if exists group_replies_insert on public.group_replies;
drop policy if exists group_replies_delete on public.group_replies;
create policy group_replies_read on public.group_replies for select to anon, authenticated
  using (true);
create policy group_replies_insert on public.group_replies for insert to authenticated
  with check (
    author_profile_id = auth.uid()::text
    and exists (
      select 1
      from public.group_topics t
      join public.group_members m on m.group_id = t.group_id
      where t.id = group_replies.topic_id and m.profile_id = auth.uid()::text
    )
  );
create policy group_replies_delete on public.group_replies for delete to authenticated
  using (author_profile_id = auth.uid()::text);

commit;

