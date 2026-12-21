# Arroboi — Leilões & Mercado de Gado (MVP)

Marketplace binacional **Brasil + Paraguai** de pecuária: “OLX do gado” + agregador de
leilões, com chat por lote, curtidas/comentários, perfil, alertas, publicidade, kits,
checkout Pix e destaque de anúncios, além do **Assistente Arroboi IA** com ferramentas reais.

- **Frontend/PWA:** React 18 + TypeScript + Vite + Tailwind, identidade monocromática P&B
  no app e criativo publicitário colorido, modo escuro (padrão) e claro, layout mobile-first
  contido em moldura de 430 px.
- **Genética:** touros, matrizes e sêmen (doses, doador, sexado/convencional, botijão) além
  do gado de corte, com filtros e campos próprios.
- **Feed dinâmico:** filtros combináveis (categoria, modalidade, faixa de preço, praça/raio) e
  ordenação por recentes, valor, views ou engajamento; blocos de genética e notícias.
- **Notícias do Agro:** mercado, genética, leite, tecnologia, sanidade, leilões, praças e
  clima, com filtros BR/PY e leitura completa em `/noticias/:slug`; curadoria local
  sinalizada como demonstrativa até ligar uma fonte editorial real.
- **Leilão ao vivo:** transmissão oficial quando configurada; sem URL válida, o app mostra
  fallback honesto e contato da leiloeira (nunca link `#` ou `example.com`).
- **WhatsApp direto:** botão contextual no card/detalhe com lote, categoria/genética, praça,
  preço e link do anúncio; `lead_events` não bloqueia a abertura.
- **Banco/Backend:** Supabase (PostgreSQL, RLS, RPCs, Realtime Presence).
- **Ingestão:** pipeline modular BR/PY com conectores HTML/JSON/SPA, normalização
  PT/ES, dedupe e scheduler resiliente.
- **Ao Vivo:** com `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`, feed, leilões, alertas,
  favoritos, perfil e chat leem/escrevem no Postgres e usam Realtime. Sem credencial, o app
  segue em fallback local silencioso (sem badge “demo” e sem inventar números de produção).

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

Sem `.env`, o app abre com o catálogo local (26 lotes binacionais, incluindo touros,
matrizes, sêmen e leite, notícias demonstrativas, conversas e histórico) para desenvolvimento
offline. Com credenciais, a fonte de verdade passa a ser o Supabase.

### Supabase (Ao Vivo)

1. Crie o projeto e habilite **Anonymous Sign-Ins** (Auth → Providers → Anonymous).
2. No SQL Editor, execute `database/schema.sql` (tabelas, índices, RLS, RPCs, triggers,
   Realtime e bucket `lot-media`) e depois `database/seed.sql`.
3. `cp .env.example .env.local` e preencha:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - opcional: `VITE_SUPABASE_BUCKET=lot-media`
4. `npm run build`. O app passa a ler/escrever no Postgres; falhas de rede caem no
   fallback local sem expor badge de demo.
5. Pix/mercado: publique `supabase/functions/pix-checkout` e `pix-webhook` e configure
   `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET` e
   `SUPABASE_SERVICE_ROLE_KEY` nos secrets das funções. O webhook deve apontar para
   `.../functions/v1/pix-webhook`.
6. E-mail comercial opcional: publique `commercial-inquiry` e configure `RESEND_API_KEY`,
   `COMMERCIAL_EMAIL_TO` e `COMMERCIAL_EMAIL_FROM`; sem isso, o app usa `mailto:`.

**RLS:** leitura pública só da vitrine (`lots.is_active`, comentários visíveis, banners,
preços); escrita, favoritos, alertas, perfil e chat exigem `auth.uid()`; diagnóstico de
ingestão exige `app_metadata.role = "admin"`. A ingestão usa `service_role` no job.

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

### Ingestão (admin)

O bloco de diagnóstico saiu do fluxo do usuário. Ele só aparece com `?admin=1` em
`/mais` ou com `VITE_SHOW_INGESTION=true`, e a leitura no banco exige
`app_metadata.role = "admin"`.

### Filtros, genética e notícias

- Categorias de genética: **Touros** (registro/CEIP), **Matrizes** (vazia/prenhe/parida + DG)
  e **Sêmen** (doses, doador, sexado/convencional, envio em botijão), com preço por cabeça,
  dose ou partida em BRL/PYG/USD.
- O painel **Filtros** combina categoria, modalidade (leilão, venda direta, genética), faixa
  de preço (≈BRL) e ordenação (recentes, menor/maior valor, views, engajamento). A praça/raio
  continua no seletor de localização.
- O feed intercala lotes, slot de **publicidade** (no máximo 1 a cada 6 lotes), bloco de
  **Notícias do Agro** e uma faixa de **Genética em destaque**.
- `/noticias` tem filtros de país (Todos/BR/PY), temas (incluindo **Leite** e **Tecnologia**)
  e leitura completa em `/noticias/:slug`, com fonte, data, tempo e link externo quando houver.

### Monetização, publicidade e destaque

- `src/data/sponsors.ts` centraliza os criativos e a tabela de preços. Slots: `feed_inline`,
  `lot_detail_banner`, `auction_header` e `commercial_card`, com estética de marca e
  `data-sponsor-slot` para QA; o criativo de exemplo usa arte SVG própria.
- O feed mostra no máximo **1 banner a cada 6 lotes** (posições 6, 12, 18...), com opção
  de **ocultar anúncios nesta sessão**. O banner de exemplo **Fazenda Guimarães** usa uma
  arte SVG 16:6 dedicada, com brasão **FG** e louros, verde-campo/dourado/creme e badge
  **EXEMPLO / FICTÍCIO** bem visível; nenhuma foto de lote é reutilizada.
- Cards “Sua empresa aqui” para leiloeiras, confinamentos, frete e nutrição mineral levam
  ao **mídia kit** em `/comercial`, com tabela de preços e contato direto por
  **WhatsApp 5567998303131** e **arroboi.brasil@gmail.com** (mailto + Edge Function
  opcional).
- Tabela: Anúncio Comum **grátis**; Destaque de Lote **R$ 59/15 dias**; Comprador
  **R$ 39/7 dias** e **R$ 69/15 dias**; Kits **R$ 149/dia**, **R$ 490/semana**,
  **R$ 1.290/mês**, **R$ 11.900/ano**; Master **R$ 3.900/mês** ou **R$ 39.000/ano**.
- **Pix:** `supabase/functions/pix-checkout` cria a cobrança no Mercado Pago e
  `pix-webhook` confirma `approved`, ativa o destaque no lote e grava notificação no sino.
  Sem `MERCADO_PAGO_ACCESS_TOKEN`/Supabase, a UI declara **sandbox/simulação** e permite
  testar a ativação sem cobrança. O Arroboi não usa escrow nem intermedeia pagamento de lote.

### Fotos do anúncio

- O fluxo **Anunciar** não pré-seleciona foto de estoque. Exige foto real da galeria
  (`accept="image/*"`) ou câmera (`capture="environment"`), com preview, remoção e limite
  de 8 MB.
- Com Supabase, a imagem é enviada para o bucket `lot-media` na pasta do `auth.uid()`;
  sem credenciais, fica como data URL local para o anúncio funcionar offline.

### Notícias e ingestão

- O seed local e `database/seed.sql` têm **8 pautas completas** (BR/PY, mercado, genética,
  leite, tecnologia, sanidade e bem-estar), com `body`, `slug` e fonte.
- A ingestão roda com `ARROBOI_OFFLINE=1` sobre snapshots; `ingestion/sources.json` lista
  fontes BR/PY (incluindo MG, Norte, Nordeste e Paraguai), respeita `robots.txt`/termos,
  normaliza moeda/praça, deduplica por `source_hash` e grava `ingestion_runs`.
- Novas fontes podem entrar por JSON (`ingestion/sources.json`) ou por variável de ambiente
  (`ARROBOI_REGIONAL_SOURCE_URL`), sem quebrar a execução offline.

### Leilão ao vivo e WhatsApp

- O modal de transmissão usa `lots.live_url` quando a leiloeira informa uma URL `https://`
  válida; sem ela, mostra status + “Transmissão oficial não informada” e contato da
  leiloeira. Nunca usamos `raw_source_url`/`example.com` como link de transmissão.
- Cards e detalhe têm WhatsApp contextual (`wa.me`) com título, categoria/genética, praça,
  preço e link do anúncio. O clique registra `whatsapp_click` em `lead_events` sem bloquear
  a abertura. Suporte opcional via `VITE_SUPPORT_WHATSAPP`.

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

### PWA

`manifest.webmanifest` + `service-worker.js` (shell em cache + fallback offline
honesto), assets de marca gerados a partir do PNG oficial (192/512/maskable/apple-touch/favicon),
botão **Instalar App** em Mais/Configurações e guia iOS (Compartilhar → Adicionar à
Tela de Início).

### Splash screen e créditos

- Splash em tela cheia (~1,35 s + fade de 320 ms), com fundo `#0A0A0A` (escuro) ou
  `#FAFAFA` (claro), logo centralizado, a frase **“Arroboi — aqui você encontra o seu
  gado”** e **“Desenvolvido por Victor Guimarães”** no rodapé.
- Exibida **uma vez por sessão** (`sessionStorage: arroboi.splash.v1`) — não repete ao
  trocar de aba/rota, mas aparece ao abrir o PWA em uma nova sessão. Respeita
  `prefers-reduced-motion`.
- O crédito também aparece no rodapé do feed e em **Mais / Configurações**.
- **Marca oficial (bitmap, sem SVG):** o símbolo é exatamente o PNG enviado pelo autor:
  - `brand/arroboi-logo-source.png` — arquivo original 1024×1024
    (sha256 `973fedae…86783c5`), preservado sem edição.
  - `public/brand/arroboi-logo-dark.png` / `arroboi-logo-light.png` — mesma arte do
    arquivo oficial; só a matte branca externa virou transparência e a versão clara é o
    negativo de luminância (nenhum traço redesenhado ou distorcido).
  - `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`,
    `favicon.png` e `favicon.ico` são derivados por `npm run brand` (roda no `prebuild`).
  - Header, splash e Mais renderizam `<img src="/brand/arroboi-logo-{dark|light}.png">`;
    não existe componente/SVG do logo no código.
  - Para trocar a arte: substitua `arroboi-logo-source.png` e rode `npm run brand`.

## Mapa do projeto

```
arroboi/
├── src/
│   ├── components/   Header, SearchBar, AssistantCard, QuickFilters, LotCard, sheets...
│   ├── pages/        Home, Leilões, Anunciar, IA Chat, Mais, Lote, Mensagens, Perfil, Salvos, Alertas
│   ├── lib/          store (local-first), actions, ai, geo, format, supabase, pwa
│   ├── data/         seed binacional (lotes, perfis, conversas, banners, preços)
│   └── hooks/        useOnlinePresence (Supabase), useSpeech, useInstallPrompt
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
| Anúncio grátis (1 a 1000+ cabeças) + destaque/comprador via Pix | `pages/CreateLot.tsx`, `BoostPlans` |
| Views deduplicadas por sessão/dia | `increment_lot_view` (RPC) |
| Monetização (slots de marca, banners, leads e destaque) | `data/sponsors.ts`, `SponsorSlot`, `BoostPlans` |
| Mídia kit, tabela de preços e checkout Pix | `pages/Commercial.tsx`, `PixCheckoutSheet`, `/comercial` |
| Ingestão agendada | `ingestion/`, `.github/workflows/ingest.yml` |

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
- QA automatizado headless (Chromium): feed, curtir, comentar, trocar praça para PY,
  detalhe do lote, modal de lance, IA com ferramentas, tema claro, publicar anúncio com
  foto, chat, filtros, notícias completas, Pix sandbox, comercial e cobertura MG/Norte/
  Nordeste/PY — sem erros de console. Execução final: **44/44 OK** (9 comercial/Pix/foto
  + 7 notícias/cobertura/scroll + 11 genética + 17 refatoração).
- Ingestão offline: 7 conectores, 18 lotes válidos, 4 descartes por regra de qualidade
  e log JSON por execução.

## Limites conhecidos (MVP)

- Autenticação usa Supabase Auth (inclusive **Anonymous Sign-In** para escrita rápida);
  sem Auth habilitado, os writes falham silenciosamente e o app segue local.
- Os conectores usam URLs `example.com` até autorização formal das fontes; os
  snapshots permitem rodar e evoluir o pipeline sem rede.
- Notícias são conteúdo local demonstrativo (`is_demo`) até conectar uma fonte editorial real.
- `lots.live_url` precisa ser informado pela leiloeira/ingestão; sem URL válida o app mostra o
  fallback honesto em vez de inventar transmissão.
- Fotos dos lotes são **fotografias reais** servidas localmente em `public/media/*.webp`
  (Pexels e Wikimedia Commons CC BY 2.0; créditos em `/media/credits.html`), sem
  dependência de URLs externas. O componente `MediaImage` aplica `loading="lazy"`,
  `object-cover` e fallback local (`fallback-gado.webp`) se uma foto falhar.
- Câmbio BRL/USD/PYG é estimado e configurável; não é cotação financeira.
- Alertas não disparam push/e-mail sem Supabase + provedor; hoje ficam salvos e
  visíveis no app.
