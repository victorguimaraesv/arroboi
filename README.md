# Arroboi — Leilões & Mercado de Gado (MVP)

Marketplace binacional **Brasil + Paraguai** de pecuária: “OLX do gado” + agregador de
leilões, com chat por lote, curtidas/comentários, perfil, alertas, destaques pagos e
**Assistente Arroboi IA** com ferramentas reais.

- **Frontend/PWA:** React 18 + TypeScript + Vite + Tailwind, 100% monocromático P&B,
  modo escuro (padrão) e claro, layout mobile-first contido em moldura de 430 px.
- **Banco/Backend:** Supabase (PostgreSQL, RLS, RPCs, Realtime Presence).
- **Ingestão:** pipeline modular BR/PY com conectores HTML/JSON/SPA, normalização
  PT/ES, dedupe e scheduler resiliente.
- **Demo offline:** sem `.env`, o app usa seed local + localStorage — nunca inventa
  números de produção (o contador online mostra “demo”).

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

Modo demo já vem com 16 lotes (MS + outros estados + Pedro Juan Caballero,
Concepción, Boquerón, Presidente Hayes, Central, Alto Paraná), conversas, banners e
histórico de preços.

### Supabase

1. `database/schema.sql` e depois `database/seed.sql` no SQL Editor.
2. `cp .env.example .env.local` e preencha `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
3. `npm run build` de novo. A UI passa a ler o Postgres, curtir/comentar no banco e
   mostrar presença real no Realtime.

### IA

Sem `VITE_AI_API_KEY`, o assistente usa o **motor local determinístico** (busca real
nos lotes, frete estimado e média por praça) — sem inventar dados. Com uma chave
OpenAI-compatible, ele usa function calling com as mesmas três ferramentas:
`search_lots`, `estimate_freight`, `get_region_average`.

### Cloudflare Pages

- **Produção:** <https://arroboi.pages.dev> — projeto `arroboi`, branch `main`.
- Build command: `npm run build` · Output: `dist`
- SPA fallback: `public/_redirects` (`/* /index.html 200`) — rotas diretas como `/leiloes`
  e `/lote/:id` respondem 200.
- `wrangler.toml` incluso (`pages_build_output_dir = "dist"`).
- Variáveis de build no dashboard (`VITE_*`).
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
| Anúncio grátis (1 a 1000+ cabeças) + destaque pago | `pages/CreateLot.tsx` |
| Views deduplicadas por sessão/dia | `increment_lot_view` (RPC) |
| Monetização (featured/sponsored/banners/leads) | schema + `AdBannerCard`, `boostLot` |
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
  detalhe do lote, modal de lance, IA com ferramentas, tema claro, publicar anúncio,
  chat com resposta rápida e filtro de leilões — sem erros de console.
- Ingestão offline: 6 conectores, 14 lotes válidos, 4 descartes por regra de qualidade
  e log JSON por execução.

## Limites conhecidos (MVP)

- Não há autenticação forte: o perfil é local (localStorage) e o RLS é permissivo
  para demonstração. O hardening está documentado em `database/README.md`.
- Os conectores usam URLs `example.com` até autorização formal das fontes; os
  snapshots permitem rodar e evoluir o pipeline sem rede.
- Fotos dos lotes são **fotografias reais** servidas localmente em `public/media/*.webp`
  (Pexels e Wikimedia Commons CC BY 2.0; créditos em `/media/credits.html`), sem
  dependência de URLs externas. O componente `MediaImage` aplica `loading="lazy"`,
  `object-cover` e fallback local (`fallback-gado.webp`) se uma foto falhar.
- Câmbio BRL/USD/PYG é estimado e configurável; não é cotação financeira.
- Alertas não disparam push/e-mail sem Supabase + provedor; hoje ficam salvos e
  visíveis no app.
