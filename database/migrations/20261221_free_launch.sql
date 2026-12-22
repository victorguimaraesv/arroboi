-- Arroboi — fase 100% gratuita (21/12/2026)
-- 1) Perfil do vendedor (avatar/capa/especialidade)
-- 2) Ciclo de vida do anúncio (preço a combinar, data do leilão, validade)
-- 3) Fim da cobrança de destaque (tabela e funções removidas)
-- 4) Limpeza de telefones placeholder
-- 5) Rótulos de tier (sponsor_tier) zerados

begin;

alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists cover_url text,
  add column if not exists specialty text;

alter table public.profiles
  drop constraint if exists profiles_specialty_check;
alter table public.profiles
  add constraint profiles_specialty_check
  check (specialty is null or specialty in ('venda_gado','leiloes','genetica','leite','confinamento','frete'));

alter table public.lots
  add column if not exists price_on_request boolean not null default false,
  add column if not exists event_at timestamptz,
  add column if not exists expires_at timestamptz;

-- "A combinar" permite preço zero; os antigos checks exigiam > 0.
alter table public.lots drop constraint if exists lots_price_check;
alter table public.lots drop constraint if exists lots_price_brl_est_check;
alter table public.lots
  add constraint lots_price_check check (price >= 0) not valid;
alter table public.lots
  add constraint lots_price_brl_est_check check (price_brl_est >= 0) not valid;

-- Sem tabela comercial: nada é vendido nem cobrado no app.
drop table if exists public.pix_charges;

-- Telefones placeholder conhecidos não devem gerar links wa.me quebrados.
update public.lots
   set whatsapp = null
 where whatsapp in ('5567999990000', '595981999000', '5567999910001', '5567999920002',
                    '595981991002', '595981993003');

-- Vendas diretas antigas ganham validade explícita de 60 dias.
update public.lots
   set expires_at = created_at + interval '60 days'
 where expires_at is null
   and source_type = 'venda_direta';

-- Legado de tier comercial: nada é vendido, então os rótulos (bronze/prata/ouro)
-- saem sem mexer nos flags de exibição (is_featured/is_sponsored).
update public.lots set sponsor_tier = null where sponsor_tier is not null;
update public.ad_banners set sponsor_tier = null where sponsor_tier is not null;
alter table public.ad_banners alter column sponsor_tier drop not null;
alter table public.ad_banners alter column sponsor_tier drop default;

-- Painel de notificações ganhou "Limpar": o dono pode apagar as próprias linhas.
drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications for delete to authenticated
  using (profile_id = auth.uid()::text);

commit;
