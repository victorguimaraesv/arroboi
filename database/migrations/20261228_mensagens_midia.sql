-- Arroboi — mídia nas mensagens diretas + conversa direta entre perfis (28/12/2026)
--
-- 1) `messages.media_url` / `messages.media_type`: foto anexada na conversa.
--    O check de `body` passa a aceitar corpo vazio quando há mídia (antes
--    exigia 1..1000 caracteres); texto puro continua com o mesmo limite.
-- 2) `conversations.kind`: 'lot' (chat do anúncio, padrão) ou 'direct'
--    (conversa entre perfis, iniciada em "Sugestões"/"Conexões").
-- 3) `conversations.lot_id` deixa de ser NOT NULL: conversa direta não tem lote.
-- 4) Bucket público `message-media` no Storage (8 MB, jpg/png/webp): leitura
--    pública; upload/update/delete só autenticado e na pasta do próprio UID.
-- 5) `messages` na publicação `supabase_realtime` (idempotente) para o chat
--    receber as mensagens novas — inclusive as com foto — em tempo real.
--
-- Idempotente: dados existentes ficam com kind = 'lot' e mídia nula.

begin;

-- ------------------------------------------------------------- mensagens ----
alter table public.messages
  add column if not exists media_url text,
  add column if not exists media_type text;

alter table public.messages drop constraint if exists messages_media_type_check;
alter table public.messages
  add constraint messages_media_type_check
  check (media_type is null or media_type in ('image', 'video', 'file'));

-- Corpo: mensagem com foto pode ir sem texto; texto puro continua limitado a
-- 1..1000. O check antigo pode ter sido criado com outro nome em bancos que não
-- partiram do schema.sql — por isso derrubamos qualquer CHECK que cite
-- `char_length(body)` antes de recriar com o nome canônico.
do $$
declare
  c record;
begin
  for c in
    select con.conname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace nsp on nsp.oid = rel.relnamespace
     where nsp.nspname = 'public'
       and rel.relname = 'messages'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%char_length(body)%'
  loop
    execute format('alter table public.messages drop constraint %I', c.conname);
  end loop;
end;
$$;

alter table public.messages
  add constraint messages_body_check
  check (
    char_length(body) <= 1000
    and (char_length(body) >= 1 or media_url is not null)
  );

-- ---------------------------------------------------------- conversas -------
alter table public.conversations
  add column if not exists kind text not null default 'lot';

alter table public.conversations drop constraint if exists conversations_kind_check;
alter table public.conversations
  add constraint conversations_kind_check
  check (kind in ('lot', 'direct'));

-- Conversa direta (perfil <-> perfil) não tem lote; o chat do anúncio segue
-- com lot_id preenchido e kind = 'lot'.
alter table public.conversations alter column lot_id drop not null;

-- ------------------------------------------------------------- storage ------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'message-media',
  'message-media',
  true,
  8388608,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists message_media_public_read on storage.objects;
drop policy if exists message_media_auth_insert on storage.objects;
drop policy if exists message_media_auth_update on storage.objects;
drop policy if exists message_media_auth_delete on storage.objects;

create policy message_media_public_read on storage.objects for select
  using (bucket_id = 'message-media');
create policy message_media_auth_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'message-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy message_media_auth_update on storage.objects for update to authenticated
  using (
    bucket_id = 'message-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy message_media_auth_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'message-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------ realtime ------
do $$
begin
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then null; when undefined_object then null;
  end;
end;
$$;

commit;
