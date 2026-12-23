-- Arroboi — perfil: raças em destaque (24/12/2026)
--
-- A tela "Conta e perfil" ganhou o campo "Raças em destaque" (catálogo em
-- src/data/breeds.ts, alinhado ao normalizador da ingestão). Antes o dado só
-- existia no localStorage; agora acompanha o perfil no Supabase.
--
-- O app reenvia o upsert sem `breeds` caso esta migration ainda não tenha sido
-- aplicada, então nada quebra enquanto ela não roda. Idempotente.

begin;

alter table public.profiles
  add column if not exists breeds text[] not null default '{}';

commit;
