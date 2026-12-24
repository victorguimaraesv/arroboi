-- Arroboi — identidade profissional do Produtor Rural (26/12/2026)
--
-- 1) `profiles.production_cycles`: ciclos de produção
--    (Cria, Recria, Recria e Engorda, Engorda/Terminação, Ciclo Completo).
-- 2) `profiles.management_types`: tipo de manejo
--    (Pasto extensivo, Rotacionado, RIP, TIP, Confinamento, Semiconfinamento,
--    ILP/ILPF, Orgânico/Regenerativo).
-- 3) `profiles.cattle_breeds`: raças do rebanho (Nelore, Angus, ...).
--
-- O catálogo fechado fica em `src/data/ruralProfile.ts` (mesma regra de
-- `breeds`/`photos`/`links`: o banco guarda text[], a UI valida). O app reenvia
-- o upsert sem estas colunas caso a migration ainda não tenha rodado, então
-- nada quebra — o bloco "Produtor Rural" só não sincroniza.
--
-- Idempotente: pode rodar mais de uma vez e não mexe em dados existentes
-- (todas nascem com default '{}').

begin;

alter table public.profiles
  add column if not exists production_cycles text[] not null default '{}',
  add column if not exists management_types text[] not null default '{}',
  add column if not exists cattle_breeds text[] not null default '{}';

comment on column public.profiles.production_cycles is
  'Ciclos de produção do produtor rural (Cria, Recria, Recria e Engorda, Engorda/Terminação, Ciclo Completo)';

comment on column public.profiles.management_types is
  'Tipos de manejo do produtor rural (Pasto extensivo, Rotacionado, RIP, TIP, Confinamento, Semiconfinamento, ILP/ILPF, Orgânico/Regenerativo)';

comment on column public.profiles.cattle_breeds is
  'Raças do rebanho declaradas pelo produtor rural';

commit;
