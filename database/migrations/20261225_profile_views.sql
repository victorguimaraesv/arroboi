-- Arroboi — visitas ao perfil (25/12/2026)
--
-- 1) `profile_views`: um registro por (perfil visitado, quem visitou) com
--    contador e data da última visita.
-- 2) `increment_profile_view(p_profile_id)`: SECURITY DEFINER — o visitante sai
--    de `auth.uid()`, nunca do payload, então ninguém infla visita de terceiro.
--    Anônimo (auth.uid() nulo) não gera contagem; dono visitando o próprio
--    perfil também não conta.
-- 3) RLS: só o DONO do perfil lê quem o visitou.

begin;

create table if not exists public.profile_views (
  profile_id text not null references public.profiles (id) on delete cascade,
  viewer_id text not null references public.profiles (id) on delete cascade,
  views_count integer not null default 1,
  first_viewed_at timestamptz not null default now(),
  last_viewed_at timestamptz not null default now(),
  primary key (profile_id, viewer_id),
  check (profile_id <> viewer_id)
);

create index if not exists profile_views_owner_idx
  on public.profile_views (profile_id, last_viewed_at desc);

alter table public.profile_views enable row level security;

-- Só o dono do perfil vê a lista de visitantes (ninguém vê quem visitou terceiros).
drop policy if exists profile_views_read_owner on public.profile_views;
create policy profile_views_read_owner on public.profile_views for select to authenticated
  using (profile_id = auth.uid()::text);

-- Sem INSERT/UPDATE/DELETE para authenticated anon: a escrita passa só pela função.

grant select on public.profile_views to authenticated;
grant select on public.profile_views to service_role;

-- Incremento atômico (upsert) usando o visitante da sessão.
create or replace function public.increment_profile_view(p_profile_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_viewer text := auth.uid()::text;
  v_count integer;
begin
  -- Sem sessão (anônimo) ou auto-visita: não conta nada.
  if v_viewer is null or p_profile_id is null or v_viewer = p_profile_id then
    return 0;
  end if;

  if not exists (select 1 from public.profiles where id = p_profile_id) then
    return 0;
  end if;

  insert into public.profile_views (profile_id, viewer_id, views_count, first_viewed_at, last_viewed_at)
  values (p_profile_id, v_viewer, 1, now(), now())
  on conflict (profile_id, viewer_id) do update
    set views_count = public.profile_views.views_count + 1,
        last_viewed_at = now()
  returning views_count into v_count;

  return coalesce(v_count, 0);
end;
$$;

grant execute on function public.increment_profile_view(text) to authenticated;
revoke all on function public.increment_profile_view(text) from anon;

commit;
