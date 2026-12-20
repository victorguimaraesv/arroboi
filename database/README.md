# Arroboi — banco de dados (Supabase/PostgreSQL)

## Aplicar no Supabase

1. Crie o projeto em <https://supabase.com>.
2. No **SQL Editor**, execute `database/schema.sql` (tabelas, índices, RLS, RPCs,
   triggers e realtime).
3. Execute `database/seed.sql` (seed binacional com 16 lotes, perfis, conversas,
   banners, histórico de preços, alertas e execuções de ingestão).
4. Copie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Project Settings → API)
   para `.env.local` na raiz do app e faça o build.
5. Para a ingestão, use `SUPABASE_SERVICE_ROLE_KEY` apenas no ambiente do job
   (`ingestion/.env` ou secret do GitHub Actions). **Nunca** exponha essa chave no frontend.

O `seed.sql` é **gerado** a partir do seed TypeScript do app:

```bash
npm run seed:sql
```

## Modelo

| Tabela | Papel |
| --- | --- |
| `profiles` | produtor / comprador / corretor / leiloeira, país, praça, fazenda, WhatsApp |
| `lots` | lote binacional (BR/PY), moeda, origem, `source_hash`, mídia, sanidade, destaques, patrocínio, contadores |
| `lot_likes` | curtidas por sessão/perfil (unique por lote+sessão) |
| `lot_comments` | comentários com denúncia/ocultação |
| `lot_views` | deduplicação de visualização por sessão + dia |
| `conversations` / `messages` | chat interno por lote |
| `price_history` | média por praça/país/categoria (série mensal) |
| `ad_banners` | propaganda nativa (leiloeira, frete, nutrição, banco, seguro, consignatária) |
| `lead_events` | cliques em WhatsApp, transmissão, chat, IA, impressões/cliques de banner |
| `alerts` | regras de busca salvas |
| `ingestion_runs` | auditoria de cada execução de conector |

Campos de monetização já no schema: `lots.is_featured`, `lots.featured_until`,
`lots.is_sponsored`, `lots.sponsor_tier`, `ad_banners.sponsor_tier` e `lead_events`.

## Funções (RPC)

| Função | Uso |
| --- | --- |
| `increment_lot_view(p_lot_id, p_day, p_session)` | views deduplicadas por sessão/dia |
| `get_region_average(p_country, p_state, p_category)` | média dos últimos 3 meses (ferramenta da IA) |
| `search_lots(...)` | busca com filtros + raio (haversine), usada pela IA/ingestão |
| `increment_banner_event(p_banner_id, p_kind)` | impressões/cliques de banner |

Contadores de curtidas e comentários são mantidos por trigger (`refresh_lot_*_count`).

## RLS (Row Level Security)

O MVP habilita RLS em todas as tabelas com:

- leitura pública de lotes ativos, comentários visíveis, banners ativos e histórico;
- escrita anônima para curtidas, comentários, conversas, mensagens, alertas e leads;
- escrita de lotes permitida para o fluxo de anúncio + ingestão.

Para **produção**, reforce:

1. Ativar Supabase Auth (e-mail/OTP) e trocar os `using (true)` por
   `owner_profile_id = auth.uid()::text` (lotes) / `author_id = auth.uid()::text`
   (comentários) / `buyer_id = auth.uid()::text` (conversas).
2. Mover inserts de lotes da ingestão para `service_role` (Edge Function ou CLI).
3. Adicionar rate limiting e moderação (Deno Edge Function) para comentários/mensagens.
4. Remover a policy de delete aberta em `lot_likes` e usar `session_id` assinado.
5. Revisar os grants das funções `security definer`.

## Realtime

O schema adiciona `lots`, `lot_comments` e `messages` à publicação
`supabase_realtime`. O app usa **Presence** no canal `arroboi-online` para o
contador “online agora”. Sem Supabase configurado, a UI mostra **Modo demo**
(nenhum número inventado).

## Testar localmente

Com Docker/Supabase CLI:

```bash
supabase start
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2-)" -f database/schema.sql
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2-)" -f database/seed.sql
```
