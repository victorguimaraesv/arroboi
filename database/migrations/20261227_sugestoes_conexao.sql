-- Arroboi — sugestões de conexão inteligentes (27/12/2026)
--
-- `suggest_profiles(p_limit)`: ranqueia perfis que o usuário ainda NÃO segue /
-- não está conectado, pontuando:
--   • tags em comum — `cattle_breeds` (3 pts), `management_types` (2 pts) e
--     `production_cycles` (2 pts);
--   • sinergia na cadeia — ex.: Cria <-> Recria e Engorda, Cria <->
--     Engorda/Terminação, Ciclo Completo <-> qualquer fase: 3 pts por fase
--     complementar do outro (fase que não é igual às minhas);
--   • mesma praça/país — mesmo estado (2 pts), mesmo país (1 pt), mesma
--     cidade (1 pt).
--
-- O visitante sai SEMPRE de `auth.uid()` (nunca do payload) e o resultado traz
-- apenas `profile_id`, `score` e `shared_tags` — o app já tem os perfis em
-- memória e monta o selo de motivo ("Nelore · RIP · MS") com o mesmo helper
-- usado no modo local (`src/lib/suggestions.ts`, mesma pontuação).
--
-- Idempotente: `create or replace function`. Sem a migration o app usa o
-- ranqueamento local — nada quebra.

begin;

create or replace function public.suggest_profiles(p_limit integer default 12)
returns table (
  profile_id text,
  score integer,
  shared_tags text[]
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select
      p.id,
      p.country_code,
      p.state,
      p.city,
      coalesce(p.production_cycles, '{}'::text[]) as production_cycles,
      coalesce(p.management_types, '{}'::text[]) as management_types,
      coalesce(p.cattle_breeds, '{}'::text[]) as cattle_breeds
    from public.profiles p
    where p.id = auth.uid()::text
  ),
  connected as (
    select c.target_profile_id as id
      from public.connections c
     where c.profile_id = auth.uid()::text
    union
    select c.profile_id
      from public.connections c
     where c.target_profile_id = auth.uid()::text
  ),
  synergy(a, b) as (
    values
      ('Cria', 'Recria'),
      ('Cria', 'Recria e Engorda'),
      ('Cria', 'Engorda/Terminação'),
      ('Recria', 'Recria e Engorda'),
      ('Recria', 'Engorda/Terminação'),
      ('Recria e Engorda', 'Engorda/Terminação'),
      ('Ciclo Completo (Cria, Recria e Engorda)', 'Cria'),
      ('Ciclo Completo (Cria, Recria e Engorda)', 'Recria'),
      ('Ciclo Completo (Cria, Recria e Engorda)', 'Recria e Engorda'),
      ('Ciclo Completo (Cria, Recria e Engorda)', 'Engorda/Terminação')
  ),
  candidates as (
    select
      p.id,
      p.country_code,
      p.state,
      p.city,
      coalesce(p.cattle_breeds, '{}'::text[]) as cattle_breeds,
      coalesce(p.management_types, '{}'::text[]) as management_types,
      coalesce(p.production_cycles, '{}'::text[]) as production_cycles,
      m.country_code as my_country,
      m.state as my_state,
      m.city as my_city,
      m.cattle_breeds as my_breeds,
      m.management_types as my_management,
      m.production_cycles as my_cycles
    from public.profiles p
    cross join me m
    where p.id <> m.id
      and p.id not in (select id from connected where id is not null)
      and coalesce(p.handle, '') <> ''
      and coalesce(p.name, '') <> ''
  ),
  tagged as (
    select
      c.id,
      c.country_code,
      c.state,
      c.city,
      c.my_country,
      c.my_state,
      c.my_city,
      -- tags em comum (texto original do candidato, sem repetir)
      (
        select coalesce(array_agg(distinct b order by b), '{}'::text[])
          from unnest(c.cattle_breeds) b
         where exists (
           select 1 from unnest(c.my_breeds) mb where lower(mb) = lower(b)
         )
      ) as breed_shared,
      (
        select coalesce(array_agg(distinct t order by t), '{}'::text[])
          from unnest(c.management_types) t
         where exists (
           select 1 from unnest(c.my_management) mt where lower(mt) = lower(t)
         )
      ) as management_shared,
      (
        select coalesce(array_agg(distinct cy order by cy), '{}'::text[])
          from unnest(c.production_cycles) cy
         where exists (
           select 1 from unnest(c.my_cycles) mc where lower(mc) = lower(cy)
         )
      ) as cycle_shared,
      -- fases complementares do candidato (não iguais às minhas)
      (
        select count(*)
          from unnest(c.production_cycles) cy
         where not exists (
                 select 1 from unnest(c.my_cycles) mc where lower(mc) = lower(cy)
               )
           and exists (
             select 1
               from synergy s
              where (
                      lower(s.a) = lower(cy)
                      and exists (
                        select 1 from unnest(c.my_cycles) mc where lower(mc) = lower(s.b)
                      )
                    )
                 or (
                      lower(s.b) = lower(cy)
                      and exists (
                        select 1 from unnest(c.my_cycles) mc where lower(mc) = lower(s.a)
                      )
                    )
           )
      ) as synergy_hits
    from candidates c
  ),
  ranked as (
    select
      t.id as profile_id,
      (
        cardinality(t.breed_shared) * 3
        + cardinality(t.management_shared) * 2
        + cardinality(t.cycle_shared) * 2
        + t.synergy_hits * 3
        + case
            when coalesce(t.state, '') <> '' and t.state = t.my_state then 2
            else 0
          end
        + case when t.country_code = t.my_country then 1 else 0 end
        + case
            when coalesce(t.city, '') <> '' and t.city = t.my_city then 1
            else 0
          end
      )::integer as score,
      t.breed_shared || t.management_shared || t.cycle_shared as shared_tags
    from tagged t
  )
  select r.profile_id, r.score, r.shared_tags
    from ranked r
   where r.score > 0
   order by r.score desc, r.profile_id
   limit greatest(1, least(coalesce(p_limit, 12), 50));
$$;

grant execute on function public.suggest_profiles(integer) to authenticated;
revoke all on function public.suggest_profiles(integer) from anon;

commit;
