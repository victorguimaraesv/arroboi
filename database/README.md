# Arroboi — banco de dados (Supabase/PostgreSQL)

## Aplicar no Supabase

1. Crie o projeto em <https://supabase.com>.
2. Em **Authentication → Providers**, habilite **Anonymous Sign-Ins** (o app usa uma
   sessão anônima para favoritos, alertas, perfil e chat com RLS por `auth.uid()`).
3. No **SQL Editor**, execute `database/schema.sql` (tabelas, índices, RLS, RPCs,
   triggers, realtime e o bucket público `lot-media`).
4. Execute `database/seed.sql` (28 lotes — corte, genética, leite, BR/PY, incluindo dois
   exemplos arquivados —, perfis, conversas, banner de casa, histórico, alertas e 8 notícias
   completas demonstrativas). Os lotes do seed têm `raw_source_url` em `arroboi.example` e
   aparecem com o selo `demo` no topo do feed — use este caminho para **preview/staging**.
   Produção usa ingestão real com URL autorizada (`ingestion/README.md`).
5. **Bancos existentes:** aplique `database/migrations/20261221_free_launch.sql`. Ele adiciona
   `profiles.avatar_url/cover_url/specialty`, `lots.price_on_request/event_at/expires_at`,
   relaxa os checks de preço (para “a combinar”), remove `pix_charges` e limpa telefones
   placeholder.
6. **Conta e comunidade:** aplique `database/migrations/20261221_social_comunidade.sql`
   (`profiles.handle` único + e-mail/Instagram/links/galeria, `connections`, `groups`,
   `group_members`, `group_topics`, `group_replies` com RLS). O app funciona sem ela em modo
   catálogo local; com ela, tudo sincroniza no Supabase.
   **Perfil — raças em destaque:** aplique também `database/migrations/20261224_perfil_racas.sql`
   (`profiles.breeds text[]`). O app reenvia o upsert sem a coluna caso ela não exista, então nada
   quebra sem a migration — o campo só não sincroniza.
   **Visitas ao perfil:** `database/migrations/20261225_profile_views.sql` (tabela
   `profile_views` + RPC `increment_profile_view`; só o dono lê quem o visitou).
   Sem ela o card “Quem viu meu perfil” mostra estado vazio — nada quebra.
   **Produtor Rural (perfil):** `database/migrations/20261226_perfil_produtor_rural.sql`
   (`profiles.production_cycles`, `management_types`, `cattle_breeds` em `text[]`). O app
   reenvia o upsert sem as colunas caso não existam — o bloco só não sincroniza.
   **Sugestões de conexão:** `database/migrations/20261227_sugestoes_conexao.sql`
   (RPC `suggest_profiles` — ranqueia perfis por tags em comum, sinergia de cadeia e
   praça, sempre a partir de `auth.uid()`). Sem ela o app usa o ranqueamento local
   equivalente (`src/lib/suggestions.ts`).
   **Chat direto com fotos:** `database/migrations/20261228_mensagens_midia.sql`
   (`messages.media_url/media_type`, `conversations.kind` + `lot_id` opcional, bucket
   `message-media` com RLS e `messages` no `supabase_realtime`). Sem ela o chat segue
   só com texto e a conversa direta fica local no aparelho.
7. **Obrigatório — feed público:** aplique `database/migrations/20261223_grants_feed_publico.sql`.
   O `schema.sql` só concedia `grant execute` nas funções; sem `grant select/insert/update/delete`
   nas tabelas o PostgREST responde `42501 permission denied for table …` (HTTP 401) **antes** de
   avaliar a RLS — e o app caía em feed vazio (`profiles`, `lot_comments`, `lot_likes`, `alerts`,
   `notifications`, `conversations`, `messages`, `connections`, `groups*` e `ingestion_runs`
   ficavam ilegíveis para `anon` e `authenticated`). A migration libera os privilégios; quem
   filtra linha a linha continua sendo a RLS.
8. **Lotes reais no ar:** a ingestão precisa rodar **gravando** (`DRY_RUN=false` +
   `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` no job). Só com `DRY_RUN=true` (padrão do
   `.env.example`) a tabela `lots` fica vazia e o feed não tem o que mostrar. Confira em
   **Mais → Diagnóstico do feed** (`?admin=1` mostra sempre) ou no console: `[arroboi][feed] …`.
9. Copie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Project Settings → API) para
   `.env.local` e para as variáveis de build do Cloudflare Pages.
10. Opcional: `VITE_SUPABASE_BUCKET=lot-media` (o schema cria esse bucket).
11. Para a ingestão, use `SUPABASE_SERVICE_ROLE_KEY` apenas no ambiente do job
   (`ingestion/.env` ou secret do GitHub Actions). **Nunca** exponha essa chave no frontend.
12. Para liberar o painel `?admin=1`, marque o usuário admin:

```sql
update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
 where email = 'seu-email@exemplo.com';
```

O `seed.sql` é **gerado** a partir do seed TypeScript do app:

```bash
npm run seed:sql
```

## Modelo

| Tabela | Papel |
| --- | --- |
| `profiles` | produtor / comprador / corretor / leiloeira, país, praça, fazenda, WhatsApp validado, bio, avatar/capa, especialidade, `breeds` e tags do Produtor Rural (`production_cycles`, `management_types`, `cattle_breeds`) |
| `lots` | lote binacional (BR/PY), corte ou genética, moeda, preço (ou `price_on_request`), origem, `source_hash`, mídia, `live_url`, `event_at`, `expires_at`, sanidade, destaques/patrocínio (legado), contadores |
| `lot_likes` | curtidas por sessão/perfil (unique por lote+sessão) |
| `lot_comments` | comentários com denúncia/ocultação |
| `lot_views` | deduplicação de visualização por sessão + dia |
| `conversations` / `messages` | chat interno: por lote (`kind = 'lot'`) ou direto entre perfis (`kind = 'direct'`, `lot_id` nulo); mensagens aceitam foto (`media_url`/`media_type`) |
| `price_history` | média por praça/país/categoria (série mensal) |
| `ad_banners` | propaganda nativa (slots de casa; sem preço/plano) |
| `lead_events` | cliques em WhatsApp, transmissão, chat, IA, impressões/cliques de banner |
| `alerts` | regras de busca salvas |
| `ingestion_runs` | auditoria de cada execução de conector |
| `news` | notícias completas com `slug`, `body`, tema, país, fonte e `is_demo` |
| `notifications` | notificações do sino por perfil |
| `connections` | conexões (amigos) entre perfis, 1 linha por lado |
| `groups` | grupos/comunidade por interesse (categoria + visibilidade) |
| `group_members` | membros de cada grupo (`@handle`) |
| `group_topics` | tópicos do fórum (título, corpo, tag, foto opcional) |
| `group_replies` | respostas em thread de cada tópico |

Campos de destaque continuam no schema (`lots.is_featured`, `featured_until`,
`is_sponsored`, `sponsor_tier`) por compatibilidade, mas **nada é vendido no app**: o
destaque é aplicado manualmente pela equipe após contato no WhatsApp/e-mail, e
`sponsor_tier` (bronze/prata/ouro) fica **nulo** — a migration zera os rótulos antigos.
`pix_charges` e as Edge Functions de Pix foram removidas na fase gratuita.


## Funções (RPC)

| Função | Uso |
| --- | --- |
| `increment_lot_view(p_lot_id, p_day, p_session)` | views deduplicadas por sessão/dia |
| `get_region_average(p_country, p_state, p_category)` | média dos últimos 3 meses (ferramenta da IA) |
| `search_lots(...)` | busca com filtros + raio (haversine), usada pela IA/ingestão |
| `increment_banner_event(p_banner_id, p_kind)` | impressões/cliques de banner |
| `increment_profile_view(p_profile_id)` | visitas ao perfil (visitante = `auth.uid()`) |
| `suggest_profiles(p_limit)` | sugestões de conexão por tags em comum + sinergia de cadeia + praça |

Contadores de curtidas e comentários são mantidos por trigger (`refresh_lot_*_count`).

## RLS (Row Level Security)

O schema aplica:

- **Leitura pública (vitrine):** `lots` ativos, comentários visíveis, banners ativos e
  histórico de preços.
- **Escrita autenticada (`auth.uid()`):** anúncios (`owner_profile_id`), perfil
  (`id`), favoritos (`profile_id`), comentários (`author_id`), alertas (`profile_id`),
  leads (`profile_id`), notificações (`profile_id`) e chat (`buyer_id`/`participant_id` + `sender_id`).
- **Rascunhos e publicações do vendedor:** `lots` (venda/leilão) e avisos no feed local; o
  perfil (`profiles`) tem avatar/capa e especialidade.
- **Admin:** `ingestion_runs` e leitura de `lead_events` exigem
  `app_metadata.role = "admin"` (função `public.is_admin()`).
- **Ingestão:** usa `service_role` no job/CLI, nunca a anon key no navegador.
- **Lot views:** escrita apenas pela RPC `SECURITY DEFINER increment_lot_view`.

O app chama **Anonymous Sign-In** do Supabase para obter um `auth.uid()` estável. Se o
provedor estiver desabilitado, as escritas falham silenciosamente e o app continua local
(leitura pública do feed segue funcionando).

## Storage

O `schema.sql` cria o bucket público **`lot-media`** (8 MB, `image/webp`,
`image/jpeg`, `image/png`):

- leitura pública das fotos;
- upload/update/delete apenas autenticado e dentro da pasta do próprio UID
  (`<uid>/arquivo.webp`);
- `media_urls` dos lotes guarda a URL pública do objeto.

A migration `20261228_mensagens_midia.sql` cria o bucket público
**`message-media`** (8 MB, `image/webp`, `image/jpeg`, `image/png`) com as
mesmas regras — upload de foto do chat em `<uid>/mensagens/...`, leitura
pública. O `media_url` da mensagem guarda a URL pública do objeto.

## Realtime

O schema adiciona `lots`, `lot_comments` e `messages` à publicação
`supabase_realtime` (a migration `20261228` reaplica `messages` de forma
idempotente). O app assina mudanças de lotes/mensagens — inclusive as mensagens
com foto — e usa **Presence** no canal `arroboi-online` para o contador “online
agora”. Sem conexão, o contador simplesmente não é exibido (nenhum número
inventado).

## Testar localmente

Com Docker/Supabase CLI:

```bash
supabase start
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2-)" -f database/schema.sql
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2-)" -f database/seed.sql
```
