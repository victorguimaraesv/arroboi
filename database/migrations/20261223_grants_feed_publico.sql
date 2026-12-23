-- Arroboi — feed público: privilégios de tabela para a RLS funcionar (23/12/2026)
--
-- CAUSA RAIZ (bug "lotes reais não carregam"):
--   O schema nunca teve `grant select/insert/update/delete` nas tabelas
--   públicas — só `grant execute` nas funções. No Postgres o privilégio de
--   tabela é verificado ANTES da RLS: sem GRANT a consulta volta
--   42501 "permission denied for table <x>" (HTTP 401 no PostgREST).
--   Com isso `profiles`, `lot_comments`, `lot_likes`, `alerts`, `notifications`,
--   `conversations`, `messages`, `connections`, `groups*`, `lot_views`,
--   `lead_events` e `ingestion_runs` respondiam 401 para `anon` e também para
--   `authenticated`; o app engolia o erro e caía no fallback local (mock).
--   `lots`, `price_history`, `news` e `ad_banners` já tinham GRANT e voltavam
--   200 — vazias (a ingestão rodou só em DRY_RUN).
--
-- As policies de RLS continuam sendo quem filtra linha a linha (database/schema.sql);
-- aqui só liberamos o privilégio para elas poderem agir.

begin;

grant usage on schema public to anon, authenticated, service_role;

-- ---------------------------------------------------- leitura pública (vitrine)
-- Perfil público (nome/foto/capa do anunciante), comentários visíveis, preço,
-- notícias e banners: o app precisa ler como visitante (sem login).
grant select on public.lots to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant select on public.lot_comments to anon, authenticated;
grant select on public.price_history to anon, authenticated;
grant select on public.news to anon, authenticated;
grant select on public.ad_banners to anon, authenticated;

-- --------------------------------------------------------- uso autenticado
-- Tabelas com RLS por auth.uid(): só `authenticated` recebe privilégio; quem vê
-- o quê continua definido nas policies (cada um só enxerga as próprias linhas).
grant select on
  public.lot_likes,
  public.lot_views,
  public.alerts,
  public.notifications,
  public.conversations,
  public.messages,
  public.connections,
  public.groups,
  public.group_members,
  public.group_topics,
  public.group_replies,
  public.lead_events,
  public.ingestion_runs
  to authenticated;

-- Escritas que o app faz via supabase-js (sempre com RLS ativa).
grant insert, update on public.profiles to authenticated;
grant insert, update on public.lots to authenticated;
grant delete on public.lots to authenticated;
grant insert, update, delete on public.lot_likes to authenticated;
grant insert, update on public.lot_comments to authenticated;
grant insert, update, delete on public.alerts to authenticated;
grant insert, update, delete on public.notifications to authenticated;
grant insert, update on public.conversations to authenticated;
grant insert on public.messages to authenticated;
grant insert on public.lead_events to authenticated;
grant insert, delete on public.connections to authenticated;
grant insert, update, delete on public.groups to authenticated;
grant insert, delete on public.group_members to authenticated;
grant insert, update, delete on public.group_topics to authenticated;
grant insert, delete on public.group_replies to authenticated;

-- `lot_views` é escrita só pela função SECURITY DEFINER increment_lot_view.
grant execute on function public.increment_lot_view(text, date, text) to anon, authenticated;

-- ----------------------------------------------------- ingestão (service_role)
-- O job de ingestão grava `lots` e registra cada execução em `ingestion_runs`.
-- A service_role ignora a RLS, mas privilégio de tabela continua valendo: sem
-- este GRANT o job respondia `permission denied for table ingestion_runs`
-- (execução #8 do workflow "Ingestão BR+PY"). O job NUNCA usa anon key.
grant select, insert, update, delete on public.ingestion_runs to service_role;
grant select, insert, update, delete on public.lots to service_role;
grant select, insert, update, delete on public.price_history to service_role;
grant select, insert, update, delete on public.news to service_role;
grant select on public.profiles to service_role;
grant select on public.ad_banners to service_role;

-- Tabelas novas criadas pelo role que roda as migrations já nascem com SELECT
-- para `authenticated` (a RLS continua obrigatória em cada tabela).
alter default privileges in schema public
  grant select on tables to authenticated;

commit;

-- Conferência rápida depois de aplicar:
--   select grantee, table_name, privilege_type
--     from information_schema.role_table_grants
--    where table_schema = 'public' and grantee in ('anon', 'authenticated')
--    order by table_name, grantee;
