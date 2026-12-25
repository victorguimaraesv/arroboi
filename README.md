# Arroboi — Leilões & Mercado de Gado (MVP)

Marketplace binacional **Brasil + Paraguai** de pecuária: “OLX do gado” + agregador de
leilões, com chat por lote, curtidas/comentários, perfil do vendedor, alertas, publicações
no feed e o **Assistente Arroboi IA** com ferramentas reais.

> **Fase 100% gratuita (21/12/2026):** publicar venda, leilão ou comunicado é gratuito.
> Nada é vendido ou cobrado dentro do app: sem plano, sem assinatura, sem checkout e sem
> tabela comercial. Destaque de
> anúncio e patrocínio são combinados **direto com a equipe** no WhatsApp
> **(67) 99830-3131** (`wa.me/5567998303131`) ou em **arroboi.brasil@gmail.com**.

- **Frontend/PWA:** React 18 + TypeScript + Vite + Tailwind, identidade monocromática P&B,
  **modo claro (padrão)** e escuro, alternância por ícone sol/lua no header (preferência
  salva no `localStorage`), layout mobile-first contido em moldura de 430 px.

- **Perfil do vendedor:** nome/fazenda, tipo, especialidade, cidade/UF, WhatsApp validado,
  bio, avatar e capa; lista de publicações com editar, pausar/reativar, encerrar e excluir.
- **Composer (`/publicar`):** três modos — **venda de gado**, **leilão** (data, leiloeira,
  lote, transmissão, status) e **comunicado** (aviso/bastidor, opção de fixar no feed).
  Tudo aparece na hora no feed e no perfil.
- **Ciclo de vida:** leilões encerrados/vencidos saem do feed e da agenda principal (ficam
  em **Encerrados**); vendas diretas valem 60 dias e podem ser encerradas manualmente.
- **Genética:** touros, matrizes e sêmen (doses, doador, sexado/convencional, botijão).
- **Feed dinâmico:** filtros combináveis (categoria, modalidade, faixa de preço, praça/raio),
  ordenação por recentes/valor/views/engajamento, blocos de cotações, genética e notícias.
- **Notícias do gado (Brasil + Paraguai):** resumos densos da pecuária de BR e PY, com **selo
  do país (`BR`/`PY`)**, **selo do portal** (ABCZ, Portal DBO, Globo Rural, Canal Rural, ABIEC,
  Compre Rural, IAGRO, Valor Agro, ABC Color Rural, La Nación PY, ARP e SENACSA), data/hora,
  crédito **“Redação Arroboi”**, link discreto para a matéria original em nova aba e leitura
  **ao vivo** via `/api/news` (Cloudflare Pages Function).
- **Leilão ao vivo:** transmissão oficial quando configurada; sem URL válida, o app mostra
  fallback honesto e contato da leiloeira (nunca link `#` ou `example.com`).
- **WhatsApp direto:** links normalizados para `55…`/`595…`; sem número válido o card usa
  “Chat no app” em vez de link quebrado. Leads não bloqueiam a abertura.
- **Notificações:** sino no header abre um bottom sheet em portal (fecha no X, no backdrop,
  no Esc, no sino e ao trocar de aba), com scroll interno e ações “marcar todas como lidas”
  e “limpar”.

- **Banco/Backend:** Supabase (PostgreSQL, RLS, RPCs, Realtime Presence).
- **Ingestão:** pipeline modular BR/PY com conectores HTML/JSON/SPA, normalização PT/ES,
  dedupe e scheduler resiliente.

> **Transparência:** o Arroboi **não intermedeia pagamentos**, não é banco/escrow e
> não é casa de leilão. Documentação sanitária/fiscal (GTA, exames e laudos no BR;
> guias e SENACSA no PY), frete e negociação são fechados entre as partes ou com a
> leiloeira oficial.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ (Cloudflare Pages)
npm run typecheck
```

Sem `.env`, o servidor de desenvolvimento (`npm run dev`) abre com o catálogo local
(28 lotes binacionais, incluindo touros, matrizes, sêmen e leite, conversas e histórico)
para desenvolver offline. Com credenciais, a fonte de verdade passa a ser o Supabase.
O build de produção nunca usa o catálogo local como fallback: sem lotes no banco, o feed
mostra o estado vazio com o convite para publicar.

### Supabase (Ao Vivo)

1. Crie o projeto e habilite **Anonymous Sign-Ins** (Auth → Providers → Anonymous).
2. No SQL Editor, execute `database/schema.sql` (tabelas, índices, RLS, RPCs, triggers,
   Realtime e bucket `lot-media`) e depois `database/seed.sql`.
3. `cp .env.example .env.local` e preencha:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - opcional: `VITE_SUPABASE_BUCKET=lot-media`
4. `npm run build`. O app passa a ler/escrever no Postgres; falhas de rede deixam o feed
   com os anúncios locais deste aparelho (sem catálogo de exemplo).
5. **Sem funções de cobrança.** A fase 100% gratuita removeu `pix-checkout`/`pix-webhook`
   e a tabela `pix_charges`. Destaque e patrocínio são combinados por WhatsApp/e-mail.
6. E-mail comercial opcional: publique `commercial-inquiry` e configure `RESEND_API_KEY`,
   `COMMERCIAL_EMAIL_TO` e `COMMERCIAL_EMAIL_FROM`; sem isso, o app usa `mailto:`.

**RLS:** leitura pública só da vitrine (`lots.is_active`, comentários visíveis, banners,
preços); escrita, favoritos, alertas, perfil e chat exigem `auth.uid()`; `ingestion_runs`
exige `app_metadata.role = "admin"`. A ingestão usa `service_role` no job.

### População do feed (dev × produção)

| Modo | Fonte dos lotes | Como habilitar | Na UI |
| --- | --- | --- | --- |
| **Desenvolvimento** (`npm run dev` sem `.env`) | `SEED_LOTS` em `src/data/lots.ts` (28 lotes BR/PY) | `npm run dev` sem credenciais | catálogo local de desenvolvimento |
| **Preview/staging** (Supabase) | `database/seed.sql` gerado de `SEED_LOTS` (`npm run seed:sql`) | aplicar `schema.sql` + `seed.sql` no SQL Editor | lotes reais do banco, sem rótulo extra |
| **Produção** | `public.lots` via ingestão real **ou** catálogo local quando o banco está vazio/fora do ar | URL autorizada + `--dry-run` + `APROVADO_WRITE` (ver `ingestion/README.md`) | lotes reais; sem lote no banco, entra o catálogo BR/PY |

- **Banco vazio ou fora do ar:** `resolveFeedLots()` em `src/lib/store.tsx` devolve
  `[...anúncios deste aparelho, ...SEED_LOTS]` quando `public.lots` retorna **0 linhas** ou a
  consulta falha — o feed nunca abre vazio, e não existe selo "demo" nem texto de diagnóstico.
  Quando o banco **tem** linhas, os lotes reais vêm primeiro e o catálogo não é usado.
- O feed **nunca** mistura catálogo com lotes reais: com `public.lots` preenchida, só Postgres +
  anúncios locais aparecem. Falha de leitura (RLS/rede) mantém os anúncios locais e o catálogo, e
  registra o erro no console (`[arroboi][feed]`).
- `npm run audit:lots` (`npx tsx scripts/audit-lots.ts`) audita catálogo local, seed.sql,
  visibilidade/arquivamento, diversidade de capas (sem repetição adjacente) e a trava
  unidade × moeda das séries de preço.
- **Checklist de entrada de fonte**: URL real, robots/auth, HTML × JSON × SPA, lote com
  quantidade + preço/unidade + localização — tabela completa em
  [`ingestion/README.md`](ingestion/README.md#source-intake-checklist-para-adicionar-leiloeirasfazendas-brpy).
- `sources.json` permanece com 7 fontes, **0 habilitadas** e 7 URLs `example.com` até
  autorização formal. Nenhuma execução com `--write` acontece sem sign-off explícito
  `APROVADO_WRITE`.

Para tornar um usuário admin (SQL Editor):

```sql
update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
 where email = 'seu-email@exemplo.com';
```

### IA

Sem `VITE_AI_API_KEY`, o assistente usa o **motor local determinístico** (busca real
nos lotes, frete estimado e média por praça) — sem inventar dados. Com uma chave
OpenAI-compatible, ele usa function calling com as mesmas três ferramentas:
`search_lots`, `estimate_freight`, `get_region_average`.

Comportamento:

- Atua como parceiro prático: cruza objetivo, caixa, prazo, área/pasto ou cocho, moeda e
  lotes do feed; compara **cria, recria, engorda, confinamento e PO**.
- Injeta o lote aberto (`/ia?lot=...`) e oferece quick replies: **Cria, recria ou
  engorda?**, **Perguntas pro vendedor**, **Riscos do lote** e **Leilão vs. venda
  direta**.
- Sempre sinaliza quando o número é estimativa ou referência do anúncio.
- Aviso legal discreto: sem intermediação de pagamento/escrow e sem emissão de
  GTA/SENACSA.
- **Autoria:** não cita o criador em respostas técnicas. Só quando o usuário pergunta
  diretamente quem criou/desenvolveu o Arroboi ou a origem do app, responde:
  “O Arroboi foi criado por Victor Guimarães — desenvolvedor de software full stack e
  IoT, piloto de avião e mecânico de helicóptero.”

### Localização e catálogo

- `src/data/locations.ts` reúne polos pecuários, leilões, feiras, frigoríficos e venda
  direta do Brasil (MS, MT, GO, MG, SP, PR, PA, TO, RO, AC, BA, RS, SC, ES, RJ, DF, MA,
  PI, AP, AM, RR, PB, PE, AL, SE, RN, CE) e do Paraguai (Amambay, Concepción, Alto
  Paraná, Canindeyú, Central, Presidente Hayes, Boquerón, San Pedro, Caaguazú, Guairá,
  Itapúa, Ñeembucú, entre outros).
- Busca pesquisável por cidade/praça; para o Brasil, consulta os municípios do **IBGE**
  por UF com cache local de 30 dias. Coordenadas de município IBGE são aproximadas pela
  capital do estado e sinalizadas na UI.
- O seletor do header ocupa uma linha inteira (sem corte de “Pedro Juan Ca...”).
- Aceita 1 cabeça (individual) a lotes fechados/confinamento, venda direta, leilão e PO,
  em **BRL, PYG ou USD**.

### Filtros, genética e notícias

- Categorias de genética: **Touros** (registro/CEIP), **Matrizes** (vazia/prenhe/parida + DG)
  e **Sêmen** (doses, doador, sexado/convencional, envio em botijão), com preço por cabeça,
  dose ou partida em BRL/PYG/USD.
- O painel **Filtros** combina categoria, modalidade (leilão, venda direta, genética), faixa
  de preço (≈BRL) e ordenação (recentes, menor/maior valor, views, engajamento). A praça/raio
  continua no seletor de localização.
- O feed intercala lotes, **espaço de publicidade nativo** (a cada 4 lotes), bloco de **Notícias
  do gado**, o painel de **Cotações da pecuária** (`PriceBoard`, com séries, média, faixa e
  amostra por praça) e uma faixa de **Genética em destaque**. Sem lote no ar, o bloco de notícias
  e o espaço "Anuncie aqui" continuam aparecendo.
- **Cotações / Gráfico:** além do feed, o **Mais** tem a aba `?aba=cotacoes` (seletor
  Menu · Cotações / Gráfico) com o `PriceBoard` completo e a lista **“Todas as séries de preço”**
  (`PriceSeriesList`, um cartão por país · estado · categoria · moeda, com último mês, média do
  período, variação, amostra e sparkline). O atalho "Cotações e gráfico" no menu leva direto
  para a aba, e a aba tem "Ver no feed" apontando para `/#cotacoes`.
- `/noticias` abre com a barra **“Portais acompanhados”** no topo (pills por portal com selo
  BR/PY, filtro por portal via `?portal=<id>` e link externo `target="_blank"` +
  `rel="noopener noreferrer"` para cada portal), seguida dos filtros de país e tema. Cada card
  mostra país, portal, tema, título, resumo denso, crédito **“Redação Arroboi”** e o link
  discreto **“Ver original”**. O bloco de notícias do feed repete a barra de portais no topo
  (atalho para `/noticias?portal=<id>`).
- **Leitura ao vivo:** `functions/api/news.js` (Cloudflare Pages Function) lê a listagem de
  notícias da ABCZ e os feeds RSS de Canal Rural, ABIEC, Compre Rural, Portal do Agronegócio e
  **Valor Agro (PY)**, com timeout por portal, cache de 10 min no edge, filtro por palavra-chave
  da pecuária (PT + ES) e corte de pauta não-pecuária (grão, café, política). Portal que falhar
  vai em `failures`; se todos falharem, o endpoint devolve `{ ok: false, items: [] }`.
- **Fallback honesto:** `src/lib/newsFeed.ts` junta a leitura ao vivo com a curadoria verificada
  (`src/data/news.ts`, com data e link reais) e nunca inventa item. Sem leitura ao vivo a UI
  mostra “Leitura ao vivo indisponível agora” + botão **Atualizar**; sem nada carregado
  mostra o estado vazio com o mesmo botão.

### Destaque, patrocínio e contato

- `src/data/sponsors.ts` guarda os **espaços de casa** (`feed_inline`, `lot_detail_banner`,
  `auction_header`, `commercial_card`) e o estoque de **espaços de publicidade** neutros
  (`AD_SLOTS`, `PROFILE_AD_SLOTS`) — sem marca fictícia: cada peça é identificada só pela
  categoria real do app (**Leiloeiras**, **Fazendas**, **Compra de gado**, **Venda de gado**,
  **Transporte**) com o rótulo **“Anuncie aqui”** e o kicker **“Espaço para anúncio”**.
  `data-ad-slot`, `data-ad-category` e `data-sponsor-slot` servem de gancho para QA. Não há preço,
  plano nem tabela comercial — o CTA leva a `/comercial?intent=patrocinio`.
- O feed injeta um espaço **nativo** a cada **4 lotes** (posições 5, 9, 13...), sempre rotulado
  **Publicidade** + **Espaço para anúncio**, com opção de **ocultar anúncios nesta sessão**
  (`useSponsorVisibility`). O perfil / **Mais** abre com um banner de espaço publicitário
  rotativo no lugar do antigo diagnóstico do feed (`data-ad-surface="profile"`).
- **Contato oficial:** WhatsApp `5567998303131` → `(67) 99830-3131`, e
  `arroboi.brasil@gmail.com` (mailto com assunto `Destaque / Patrocínio - Arroboi`).
  A mensagem sai contextual: anúncio (título/ID), praça, nome/fazenda e segmento.
- **Publicação gratuita:** não há cobrança para venda, leilão ou comunicado. O destaque é
  opcional e combinado direto com a equipe — sem checkout dentro do app.
- Edge Function opcional `commercial-inquiry` envia o mesmo conteúdo por e-mail (Resend).

### Fotos do anúncio

- O composer **não pré-seleciona foto de estoque**. Exige foto real da galeria
  (`accept="image/*"`) ou câmera (`capture="environment"`), com preview, remoção e limite
  de 8 MB. O comunicado aceita imagem opcional.
- Com Supabase, a imagem é enviada para o bucket `lot-media` na pasta do `auth.uid()`;
  sem credenciais, fica como data URL local para o anúncio funcionar offline.
- Avatar e capa do perfil usam o mesmo upload.

### Ciclo de vida: leilões e vendas vencidos

- `src/lib/lotStatus.ts` define `isLotVisible`, `isExpired`, `isClosed` e
  `isFeaturedActive`.
- **Leilão** com `auction_status = 'closed'` ou `event_at + 6h` no passado sai do feed e da
  agenda; aparece apenas na aba **Encerrados** de `/leiloes`.
- **Venda direta** vale 60 dias (`expires_at`), prorrogável ao editar; pausar/encerrar está
  no perfil e remove o item do feed na hora.
- Destaque só vale enquanto `featured_until` não passou (flags antigas continuam compatíveis,
  com padrão gratuito/desativado).
- Seeds: `lot_br_leilao_encerrado` e `lot_br_venda_vencida` existem só para provar o arquivamento.

### Telefones e links wa.me

- `normalizeWhatsApp()` aceita máscara/`+55` e devolve `55...` ou `595...`; links são sempre
  `https://wa.me/<11-13 dígitos>`. Números inválidos não geram botão: o card cai em
  **Chat no app**.
- Placeholders (`5567999990000` e afins) foram removidos dos seeds; `database/migrations/20261221_free_launch.sql`
  limpa esses valores no banco.
- Suporte usa o número oficial por padrão (`VITE_SUPPORT_WHATSAPP` só sobrescreve).

### Notícias da pecuária

- `src/data/news.ts` traz a **curadoria verificada** (20 itens, BR + PY) com título, resumo
  denso (2–4 frases com números, prazos e o que muda), tema, selo do portal, país, data/hora,
  crédito “Redação Arroboi” e link para a matéria original: **ABCZ** (RGD digital, exposições
  2027, leilão da ABCZ Jovem, Semiárido), **Portal DBO** (registro da raça Boran, Agro-Pecuária
  CFM), **Globo Rural** e **Portal do Agronegócio** (boi gordo, abate em Goiás), **ABIEC**
  (exportações), **Compre Rural** (aftosa sem vacinação, manejo de pastagem), **IAGRO**
  (declaração de rebanho) e **Valor Agro (PY)** (SENACSA e bovinos em risco, frigoríficos e boi
  gordo, FrigoNorte/Ramax, ARP e realocação de gado, BCP e refinanciamento, Itapúa como refúgio).
- `src/data/newsSources.ts` registra os portais acompanhados (badge, nome, URL e país).
- `functions/_lib/news.js` faz o parse de RSS/Atom e da listagem da ABCZ (extrai `meta
  description`/primeiro parágrafo da matéria), classifica tema e país (BR/PY), imprime o crédito
  “Redação Arroboi” em cada item e equilibra o recorte (até 12 BR + 8 PY); `functions/api/news.js`
  serve `/api/news` com cache de 10 minutos.
- A ingestão de **lotes** (`ingestion/`) é outro pipeline e não foi alterada: roda com
  `ARROBOI_OFFLINE=1` sobre snapshots; `ingestion/sources.json` lista fontes BR/PY, respeita
  `robots.txt`/termos, normaliza moeda/praça, deduplica por `source_hash` e grava
  `ingestion_runs`. Novas fontes entram por JSON ou por variável de ambiente
  (`ARROBOI_REGIONAL_SOURCE_URL`), sem quebrar a execução offline.

### Ingestão automática (GitHub Actions)

- Workflow **`.github/workflows/ingest-br-py.yml`** (aba **Actions → Ingestão BR+PY**):
  `schedule` em `0 10 * * *` e `0 22 * * *` (UTC) = **06:00 e 18:00** em Campo Grande/MS,
  `workflow_dispatch` com input `dry_run` (`true`/`false`), `concurrency` sem sobreposição e
  artifact `ingestion/logs/*.json` por **14 dias**.
- **Secrets obrigatórios** em Settings → Secrets and variables → Actions:
  `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (service role só no job; nunca no frontend).
- `npm run ingest` em `ingestion/` respeita `DRY_RUN`: `true` gera apenas log/resumo;
  `false` (com os secrets) faz `upsert` em lotes na tabela `lots` **sempre gratuito**
  (`is_featured: false`, `is_sponsored: false`, `sponsor_tier: null`), deduplicando por
  `source_hash` e por `(raw_source_url, country_code)`, e desativa (`is_active: false` +
  `auction_status: 'closed'` em leilões) o que venceu — leilão `event_at + 6h`, `expires_at`
  no passado ou venda direta com mais de 60 dias.
- Rodar manualmente: **Actions → Ingestão BR+PY → Run workflow** (primeiro com
  `dry_run = true`, confira o artifact e depois repita com `false`).

### Leilão ao vivo e WhatsApp

- O modal de transmissão usa `lots.live_url` quando a leiloeira informa uma URL `https://`
  válida; sem ela, mostra status + “Transmissão oficial não informada” e contato da
  leiloeira. Nunca usamos `raw_source_url`/`example.com` como link de transmissão.
- Cards e detalhe têm WhatsApp contextual (`wa.me`) com título, categoria/genética, praça,
  preço (ou “a combinar”) e link do anúncio. O clique registra `whatsapp_click` em
  `lead_events` sem bloquear a abertura. O suporte usa o número oficial por padrão;
  `VITE_SUPPORT_WHATSAPP` apenas sobrescreve.

### Cloudflare Pages

- **Produção:** <https://arroboi.pages.dev> — projeto `arroboi`, branch `main`.
- Build command: `npm run build` · Output: `dist`
- SPA fallback: `public/_redirects` (`/* /index.html 200`) — rotas diretas como `/leiloes`
  e `/lote/:id` respondem 200.
- `wrangler.toml` incluso (`pages_build_output_dir = "dist"`).
- Variáveis de build no dashboard (`VITE_*`): `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_BUCKET` (opcional), `VITE_AI_API_KEY`
  (opcional), `VITE_AI_BASE_URL`, `VITE_AI_MODEL`, `VITE_SUPPORT_WHATSAPP` (opcional) e
  `VITE_SHOW_INGESTION=false`.
- Deploy manual: `npm run deploy` (usa wrangler 3.112 por compatibilidade com Node 18;
  em Node 22+ pode usar `wrangler@4`).

### QA / auditorias

```bash
npm run typecheck && npm run build      # build + service worker versionado
node scripts/e2e.mjs                    # E2E local (vite preview em :4173)
npx tsx scripts/audit-lots.ts           # visibilidade/telefones do catálogo (21/12/2026)
node scripts/audit-rendered.mjs         # varre innerText de rotas/modais
node scripts/audit-prod.mjs             # smoke de produção (BASE_URL=…)
```

### PWA

`manifest.webmanifest` + `service-worker.js` (shell em cache + fallback offline
honesto), assets de marca gerados a partir do PNG oficial (192/512/maskable/apple-touch/favicon),
botão **Instalar App** em Mais/Configurações e guia iOS (Compartilhar → Adicionar à
Tela de Início).

Cache versionado por build: `scripts/stamp-sw.mjs` roda no `postbuild` e troca
`__BUILD_ID__` no `dist/service-worker.js` por `AAAAMMDD-<hash do index.html>`, então cada
deploy muda o nome do cache do shell e o anterior é apagado no `activate`. Navegação é
rede-primeiro; `/assets/*` (com hash) é cache-primeiro; marca/manifesto/mídia usam
stale-while-revalidate (atualizam na visita seguinte). `public/_headers` mantém
`service-worker.js`, `/` e `/index.html` como `no-cache` e os assets como `immutable`.


### Splash screen e créditos

- Splash em tela cheia (~1,35 s + fade de 320 ms), com fundo `#0A0A0A` (escuro) ou
  `#FAFAFA` (claro), logo centralizado, a frase **“Arroboi — aqui você encontra o seu
  gado”** e **“Desenvolvido por Victor Guimarães”** no rodapé.
- Exibida **uma vez por sessão** (`sessionStorage: arroboi.splash.v1`) — não repete ao
  trocar de aba/rota, mas aparece ao abrir o PWA em uma nova sessão. Respeita
  `prefers-reduced-motion`.
- O crédito também aparece no rodapé do feed e em **Mais / Configurações**.
- **Marca oficial (bitmap, sem SVG):** o símbolo é exatamente o PNG enviado pelo autor.
  - `brand/arroboi-logo-source.png` — arquivo original 1024×1024
    (sha256 `973fedae…86783c5`), preservado sem edição.
  - `public/brand/arroboi-mark-light.png` / `arroboi-mark-dark.png` — **só o emblema**
    (@ + Nelore), sem o tile/moldura do arquivo original: derivado por máscara de
    luminância + recorte circular (`scripts/build-brand-assets.mjs`), sem redesenho.
    O tom acompanha a superfície: `-dark` em fundo claro, `-light` em fundo escuro
    (e `tone="inverse"` dentro da vitrine comercial, que é invertida por tema).
  - `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`,
    `favicon.png` e `favicon.ico` — fundo sólido `#0A0A0A`, emblema branco centrado com
    margem segura (78% / 62% no maskable), **sem cantos arredondados nem moldura**.
  - Header, splash e vitrine renderizam `<BrandMark />` (`src/components/Brand.tsx`);
    não existe componente/SVG do logo no código.
  - Para trocar a arte: substitua `arroboi-logo-source.png` e rode `npm run brand`.

## Mapa do projeto

```
arroboi/
├── src/
│   ├── components/   Header, SearchBar, AssistantCard, QuickFilters, LotCard, sheets...
│   ├── pages/        Home, Leilões, Anunciar, IA Chat, Mais, Lote, Mensagens, Perfil, Salvos, Alertas
│   ├── lib/          store (local-first), actions, ai, geo, format, supabase, pwa
│   ├── data/         seed binacional + curadoria de notícias (news.ts, newsSources.ts)
│   └── hooks/        useOnlinePresence (Supabase), useSpeech, useInstallPrompt, useNewsFeed
├── functions/        Cloudflare Pages Functions: /api/news (RSS + listagem da ABCZ)
├── database/         schema.sql, seed.sql (gerado), README
├── ingestion/        conectores BR/PY, normalizers, dedupe, scheduler, seeds, CLI
├── public/           manifest, service-worker, brand (PNG oficial + derivados), fotos WebP + créditos
├── scripts/          build-brand-assets, build-seed-sql
└── .github/workflows/ingest.yml
```

## Fluxos principais

| Fluxo | Onde |
| --- | --- |
| Feed binacional com distância e moeda local | `src/pages/Home.tsx`, `LotCard` |
| Praça/país/raio/GPS (manual > GPS > Campo Grande) | `LocationSheet`, `lib/geo.ts` |
| Busca por voz (Web Speech API) | `SearchBar`, `useSpeech` |
| IA com override explícito de país/UF/cidade | `lib/ai.ts`, `pages/AiChat.tsx` |
| Curtir/comentar com contadores reais e anti-spam | `lib/actions.ts`, `CommentsSheet` |
| Chat por lote com respostas rápidas, bloqueio e denúncia | `pages/Messages.tsx` |
| Chat direto com foto (compressão no cliente, prévia, lightbox, realtime) | `pages/Messages.tsx`, `components/ImageLightbox.tsx`, `lib/storage.ts` |
| Identidade do Produtor Rural (ciclos, manejo, raças) em chips + tags clicáveis | `data/ruralProfile.ts`, `pages/Profile.tsx`, `pages/PublicProfile.tsx` |
| Sugestões de conexão com motivo (“Nelore · RIP · MS”) + Conectar/Mensagem | `lib/suggestions.ts`, `components/SuggestionList.tsx`, `ConnectionsSheet` |
| Composer: venda, leilão e comunicado (grátis) | `pages/CreateLot.tsx`, `/publicar` |
| Perfil do vendedor (avatar, capa, especialidade, publicações) | `pages/Profile.tsx` |
| Ciclo de vida de anúncio/leilão (vencido, encerrado, histórico) | `lib/lotStatus.ts`, `/leiloes` |
| Views deduplicadas por sessão/dia | `increment_lot_view` (RPC) |
| Destaque/patrocínio por WhatsApp e e-mail | `lib/commercial.ts`, `pages/Commercial.tsx` |
| Publicidade nativa neutra (feed + perfil) | `data/sponsors.ts` (`AD_SLOTS`), `components/FeedAdCard.tsx` |
| Cotações no feed e na aba do Mais (`?aba=cotacoes`) | `components/PriceBoard.tsx`, `components/PriceSeriesList.tsx`, `pages/More.tsx` |
| Notícias do gado (BR + PY): portais no topo, curadoria + `/api/news` ao vivo | `data/news.ts`, `data/newsSources.ts`, `lib/newsFeed.ts`, `functions/api/news.js`, `components/NewsCard.tsx`, `components/NewsStrip.tsx`, `pages/News.tsx` |
| Ingestão agendada | `ingestion/`, `.github/workflows/ingest-br-py.yml` |

## Scripts úteis

```bash
npm run brand       # regenera os assets do logo (sharp)
npm run seed:sql    # regenera database/seed.sql a partir do seed TS
npm run ingest      # pipeline offline (dry-run)
```

As fotos dos lotes ficam em `public/media/*.webp` (1200×750, qualidade 66) e são
servidas localmente em `/media/...`; os créditos/licenças estão em
`public/media/credits.html`.

## Checklist de validação executado

- `npm run typecheck` (frontend) e `tsc --noEmit` (ingestion) sem erros.
- `npm run build` gerando `dist/`.
- **Auditoria do render (`scripts/audit-rendered.mjs`)**: 18 rotas + 3 modais sem termos
  comerciais proibidos (`TOTAL HITS: 0`).
- `scripts/e2e.mjs` (Playwright) cobre feed, publicar/editar/pausar/encerrar, WhatsApp, fórum e
  tema; a etapa de **login por e-mail** do roteiro é anterior à tela atual de senha/link mágico
  e precisa de caixa de e-mail real para seguir — pare aí se for rodar local.
- Ingestão offline: 7 conectores, 18 lotes válidos, 4 descartes por regra de qualidade
  e log JSON por execução.

## Limites conhecidos (MVP)

- Autenticação usa Supabase Auth (inclusive **Anonymous Sign-In** para escrita rápida);
  sem Auth habilitado, os writes falham silenciosamente e o app segue local.
- Os conectores usam URLs `example.com` até autorização formal das fontes; os
  snapshots permitem rodar e evoluir o pipeline sem rede.
- As notícias são resumos assinados pela **Redação Arroboi** com base em matérias reais de
  portais de BR e PY (mais a leitura ao vivo de ABCZ/Canal Rural/ABIEC/Compre Rural/Portal do
  Agronegócio/Valor Agro). Nada é gerado por IA nem inventado; portal fora do ar aparece como
  “Leitura ao vivo indisponível agora” com botão de atualizar.
- `lots.live_url` precisa ser informado pela leiloeira/ingestão; sem URL válida o app mostra o
  fallback honesto em vez de inventar transmissão.
- Fotos dos lotes são **fotografias reais** servidas localmente em `public/media/*.webp`
  (Pexels e Wikimedia Commons CC BY 2.0; créditos em `/media/credits.html`), sem
  dependência de URLs externas. O componente `MediaImage` aplica `loading="lazy"`,
  `object-cover` e fallback local (`fallback-gado.webp`) se uma foto falhar.
- Câmbio BRL/USD/PYG é estimado e configurável; não é cotação financeira.
- Alertas não disparam push/e-mail sem Supabase + provedor; hoje ficam salvos e
  visíveis no app.
- Destaque/patrocínio não tem autoatendimento: depende de contato humano no WhatsApp/e-mail.
- Anúncios com número inválido aparecem sem botão de WhatsApp (usa chat interno); a
  validação fica também no banco via migration de limpeza.
