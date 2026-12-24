# Arroboi — pipeline de ingestão (BR + PY)

Pipeline modular para alimentar o Arroboi com lotes de leiloeiras, consignatárias e
portais de venda direta do **Brasil** e do **Paraguai**, sem acoplar o frontend.

```
ingestion/
├── connectors/
│   ├── br/   programa-leiloes (HTML), leiloeira-vale-parana (HTML paginado), portal-pecuaria (JSON), regional-portal (JSON)
│   └── py/   consignataria-del-este (HTML ES), ganadera-concepcion (JSON), feria-concepcion (SPA → Playwright), tropeando (JSON: periodo-actual + subastas-filtrado)
├── normalizers/  texto PT/ES, raças, categorias, kg ↔ @, moedas BRL/USD/PYG, geolocalização
├── core/         http (UA rotation + rate limit + robots.txt), retry/backoff, dedupe, persistência, runner
├── seeds/        snapshots realistas para rodar 100% offline
└── src/cli.ts    CLI de execução
```

## Rodar offline (sem rede, com snapshots)

```bash
cd ingestion
npm install
npm run ingest:dry      # tsx src/cli.ts --offline --dry-run
```

Saída: tabela por conector (encontrados / novos / atualizados / descartados / erros),
lista de descartes com motivo e um log JSON em `ingestion/logs/`.

## Rodar online (com Supabase)

```bash
export SUPABASE_URL="https://SEU_PROJETO.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="..."   # service role: escrita de lotes/ingestion_runs
npx tsx src/cli.ts --online --write --country=BR
```

- `--connector=programa-leiloes-br` roda apenas um conector.
- `--limit=20` limita itens por conector (útil em testes).
- Sem `--write` (ou sem credenciais) roda em modo relatório (`dry-run`).

> **Importante:** as URLs em `sourceUrl` usam domínios `example.com` de propósito.
> Substitua pelas URLs reais **somente após autorização formal** de cada leiloeira,
> consignatária ou portal. O `robots.txt` é respeitado por padrão
> (`HttpClient`), assim como rate limit por domínio e rotação de User-Agent.

## Regras de qualidade aplicadas

| Regra | Ação |
| --- | --- |
| Sem cidade/UF/departamento | descarta (`sem_localizacao`) |
| Preço ausente/zero/inválido | descarta (`preco_invalido`) |
| Quantidade inválida | descarta (`quantidade_invalida`) |
| Peso fora de 40–2.000 kg | descarta (`peso_invalido`) |
| Lote sumiu da fonte | `missing_runs += 1` |
| Sumiu por 3 execuções seguidas (`ARROBOI_MAX_MISSING`) | `is_active = false` (não apaga histórico) |

## Deduplicação

`source_hash = sha256(connector | país | external_id)` ou, sem id externo,
`sha256(connector | país | título | cidade | preço | data)`. Reexecuções atualizam
apenas preço/status e `last_seen_at`; o restante é preservado.

## Moedas e unidades

- `kg ↔ @`: `@ = kg / 30` (peso vivo) — arredondado a 1 casa.
- Cotações estimadas para ordenação/filtro: `ARROBOI_BRL_RATE`, `ARROBOI_USD_RATE`,
  `ARROBOI_PYG_RATE`. **Não são cotações financeiras.**
- Raças normalizadas: Nelore, Brangus, Braford, Brahman, Angus, Hereford, Canchim,
  Senepol, Guzerá, Tabapuã, Gir, Anelorado, Cruzado.
- Categorias: bezerro, desmama, boi gordo, novilho, novilha, vaca de invernada,
  touro PO, confinamento, pequeno lote.

## Páginas SPA (Playwright)

`feria-concepcion-py` tenta HTML e, se vier vazio, aciona o fallback:

```bash
cd ingestion
npm i -D playwright
npx playwright install chromium
```

Sem Playwright, o conector falha com mensagem explícita (nunca retorna dados falsos).

## Agendamento

### GitHub Actions (2× ao dia)

Workflow: **`.github/workflows/ingest-br-py.yml`** (nome: *Ingestão BR+PY*).

- `schedule`: `0 10 * * *` e `0 22 * * *` (UTC) = **06:00 e 18:00** em Campo Grande/MS (UTC-4).
- `workflow_dispatch` com input **`dry_run`** (`false`/`true`, padrão **`false`** = grava).
- Roda sempre `--online --write` (`dryRun=não`); `--dry-run` só quando `dry_run=true`.
- `concurrency: ingest-br-py` com `cancel-in-progress: false` — nunca sobrepõe execuções.
- Artifact `ingestion/logs/*.json` com retenção de **14 dias** (sobe mesmo em falha).

**Secrets obrigatórios** (Settings → Secrets and variables → Actions):

| Secret | Valor |
| --- | --- |
| `SUPABASE_URL` | `https://SEU_PROJETO.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → `service_role` (nunca no frontend) |

O job tem um passo **"Conferir credenciais do Supabase"** que **falha** quando:

- falta `SUPABASE_URL` ou `SUPABASE_SERVICE_ROLE_KEY` (com `dry_run=false`);
- a chave cadastrada é `sb_publishable_…` (anon/publishable).

O CLI também bloqueia a escrita e sai com código 1 quando a service role não é
reconhecida (`supabase=anon`/`ausente` na linha de abertura) — antes ele caía na
anon key e o job ficava verde sem gravar nada. Na tabela final, `dry-run`
aparece como **0 novos**: nada é escrito de verdade.

**Pré-requisito no banco:** aplicar
`database/migrations/20261223_grants_feed_publico.sql` (dá `GRANT` de tabela para
`anon`/`authenticated` e `service_role`, incluindo `ingestion_runs`). Sem isso o
job registra `permission denied for table ingestion_runs`.

**Primeira execução manual:**

1. Suba o repositório no GitHub com `.github/workflows/ingest-br-py.yml`.
2. Cadastre os dois secrets acima (a chave precisa ser a `service_role`).
3. Aba **Actions** → **Ingestão BR+PY** → **Run workflow**.
4. Deixe `dry_run = false` (padrão) para gravar e confira no artifact
   `ingest-logs-<run_id>` a linha `supabase=service_role` e `dryRun=não`.
   Use `dry_run = true` apenas quando quiser só o relatório.

### Outros agendadores

- **Cloudflare Cron Trigger**: chame o mesmo CLI em um Worker/Container com `tsx`
  ou exponha `runIngestion()`; os segredos ficam no ambiente.
- **Local**: `cron`/`systemd` chamando `npm --prefix ingestion run ingest`.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | persistência e `ingestion_runs` (a chave precisa ser `service_role`; não há fallback para anon) |
| `DRY_RUN=true` | só relatório (não escreve no banco) |
| `DRY_RUN=false` | grava no Supabase (exige `SUPABASE_*` com `service_role`) |
| `ARROBOI_OFFLINE=1` | força snapshots locais |
| `ARROBOI_MAX_MISSING=3` | execuções até desativar lote ausente |
| `ARROBOI_MIN_DELAY_MS=1200` | rate limit por domínio |
| `ARROBOI_MAX_RETRIES=3` | retries com backoff exponencial |
| `ARROBOI_USD_RATE`, `ARROBOI_PYG_RATE` | conversão estimada |
| `ARROBOI_SOURCE_TROPEANDO_URL` | URL da API do Tropeando (padrão `https://www.tropeando.com.py/api`) |
| `ARROBOI_TROPEANDO_RECENT_DAYS=45` | janela do fallback `/subastas` quando o período vigente vem vazio |
| `ARROBOI_LOG_DIR=logs` | diretório dos logs JSON |
| `ARROBOI_DEBUG=1` | log detalhado |

## Testes rápidos

```bash
npm run typecheck                 # TypeScript estrito
npm run ingest:dry                # pipeline completo offline

# O registry deixa todas as fontes pendentes com enabled: false (URLs ainda
# são placeholder). Para testar um conector com o snapshot local:
npx tsx src/cli.ts --offline --connector=programa-leiloes-br
npx tsx src/cli.ts --offline --dry-run --connector=tropeando-py --limit=15

# Online, sem gravar (usa a URL real do registry ou a envUrl):
npx tsx src/cli.ts --online --dry-run --connector=tropeando-py --limit=15
# Equivalente ao agendamento (env ativa a fonte sem editar sources.json):
ARROBOI_SOURCE_TROPEANDO_URL=https://www.tropeando.com.py/api \
  npx tsx src/cli.ts --online --dry-run --limit=15
```

## Registry de fontes (`sources.json`)

`sources.json` é o registry declarativo: cada fonte declara `id`, `country`
(BR|PY), `kind` (`auction|consignataria|fair|farm_direct|pdf`), `adapter`,
`enabled`, `requiresBrowser`, `baseUrl`, `scheduleGroup` (`daily|auctions|weekly`),
`seed` e `envUrl`. `src/connectors/registry.ts` valida e resolve; `src/connectors/index.ts`
liga cada `adapter` à implementação real.

Regras de segurança:

- **`example.com` nunca roda online**: URL placeholder (`example.com`, `.com.br`,
  `.com.py`) é forçada para fora mesmo com `enabled: true`.
- **Pendente = `enabled: false`**: mantenha assim até ter URL/parser real. Para
  ligar sem editar o JSON, defina a variável de `envUrl` (ex.:
  `ARROBOI_SOURCE_PROGRAMA_LEILOES_URL=https://…`): URL real liga a fonte.
- **`requiresBrowser: true`** (SPA) só entra com `--browser` /
  `ARROBOI_BROWSER=1`. No workflow isso é o input `with_browser=true`, que é o
  único caso que instala o Playwright.
- **`scheduleGroup`** permite rodar só um grupo: `--group=auctions|daily|weekly`.

Flags do CLI: `--online|--offline`, `--write|--dry-run`, `--browser`,
`--group=`, `--country=BR|PY`, `--connector=<id>`, `--include-disabled`, `--limit=N`,
`--check` (mapa do registry: não faz rede nem fala com o banco).
O resumo final mostra `ok · parcial(is) · falhou(aram) · fontes fora`, e cada
fonte roda isolada (timeout `ARROBOI_CONNECTOR_TIMEOUT_MS`, retry curto
`ARROBOI_CONNECTOR_RETRIES`): uma fonte cair não derruba o job.

### Onde cada fonte resolve URL e parser

A URL sai de `envUrl` (se definida) → senão `baseUrl`; o parser é o adaptador
listado em `ADAPTER_IMPLS` (`src/connectors/index.ts`).

| Fonte (`id`) | Adaptador / parser | Env de URL | `requiresBrowser` | Grupo |
| --- | --- | --- | --- | --- |
| `programa-leiloes-br` | `connectors/br/programa-leiloes.ts` (HTML → cheerio) | `ARROBOI_SOURCE_PROGRAMA_LEILOES_URL` | não | `auctions` |
| `leiloeira-vale-parana-br` | `connectors/br/leiloeira-vale-parana.ts` (HTML, 2 páginas) | `ARROBOI_SOURCE_VALE_PARANA_URL` | não | `auctions` |
| `portal-pecuaria-br` | `connectors/br/portal-pecuaria.ts` (JSON) | `ARROBOI_SOURCE_PORTAL_PECUARIA_URL` | não | `daily` |
| `regional-br-norte-mg-ne` | `connectors/br/regional-portal.ts` (JSON) | `ARROBOI_REGIONAL_SOURCE_URL` | não | `daily` |
| `consignataria-del-este-py` | `connectors/py/consignataria-del-este.ts` (HTML) | `ARROBOI_SOURCE_CONSIGNATARIA_DEL_ESTE_URL` | não | `auctions` |
| `ganadera-concepcion-py` | `connectors/py/ganadera-concepcion.ts` (JSON) | `ARROBOI_SOURCE_GANADERA_CONCEPCION_URL` | não | `daily` |
| `feria-concepcion-py` | `connectors/py/feria-concepcion.ts` (HTML renderizado) | `ARROBOI_SOURCE_FERIA_CONCEPCION_URL` | **sim** | `weekly` |
| `tropeando-py` | `connectors/py/tropeando.ts` (JSON: `periodo-actual` + `subastas-filtrado`) | `ARROBOI_SOURCE_TROPEANDO_URL` | não | `auctions` |

### Agendamento automático a cada 30 min (`ingest.yml`)

Workflow: **`.github/workflows/ingest.yml`** (*Ingestão automática BR+PY (30 min)*).

- `schedule`: `*/30 * * * *` + `workflow_dispatch` (`dry_run` padrão **`true`**, `connectors`
  opcional separado por vírgula).
- **Trava de aprovação:** o job tem `if: vars.INGEST_ENABLED == 'true'`. Sem essa variável o
  workflow **não executa** (nem agendado, nem manual) — fica desligado até o `APROVADO_WRITE`
  ser registrado.
- Agendado (com a trava ligada) roda `--online --write`; dispatch manual roda `--dry-run`
  por padrão e só usa `--write` com `dry_run=false` explícito.
- `concurrency: arroboi-ingest-30m`, `cancel-in-progress: false`; logs `ingestion/logs/*.json`
  sobem como artifact por 14 dias.
- Ativação da fonte PY sem editar `sources.json`: `ARROBOI_SOURCE_TROPEANDO_URL`
  (padrão `https://www.tropeando.com.py/api`) é injetada no job.

**Para ligar a auto-ingestão (checklist):**

1. Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (service_role).
2. Variáveis: `INGEST_ENABLED=true`; opcional `INGEST_CONNECTORS=tropeando-py` (limita aos
   conectores aprovados) e `TROPEANDO_SOURCE_URL`.
3. Banco: aplicar `database/schema.sql` + `database/migrations/20261223_grants_feed_publico.sql`
   (GRANT de tabela inclui `ingestion_runs`) e `20261221_free_launch.sql` (`event_at`/`expires_at`).
4. Rodar 1× **Actions → Ingestão automática BR+PY (30 min) → Run workflow** com `dry_run=true`,
   conferir `6 → 6` normalizados e `0` descartes; depois registrar
   **`APROVADO_WRITE tropeando-py`** e ligar `INGEST_ENABLED=true`.

### Fontes reais testadas em dry-run (24/12/2026)

| Fonte | URL | Resultado | Bruto | Normalizado | Descartes / motivo | Situação |
| --- | --- | --- | --- | --- | --- | --- |
| Tropeando (PY) | `tropeando.com.py/subastas` → API `/api/periodo-actual` + `POST /api/subastas-filtrado` | HTTP 200 (Playwright `--browser` renderiza 6 cards; API JSON idem) | 6 | **6** | 0 | **válida** (`tropeando-py`, `enabled:false` no repo) |
| Programa Leilões (BR) | `programaleiloes.com/agenda/23-12-2026` + `/agenda/leilao/91927-…` | HTTP 200 (agenda 2 leilões) | 2 | 0 | `quantidade_invalida` (agenda não publica cabeças/preço) | agenda apenas |
| Central Leilões (BR) | `centralleiloes.com.br/leilao-2658-…` / `2659-…` | HTTP 200 (página de evento + regulamento PDF) | 0 | 0 | sem tabela de lotes no HTML | não viável sem PDF |
| Leiloário (BR) | `leiloario.com.br/lote/...` | HTTP **403** (WAF) | 0 | 0 | `bloqueada` | não usar sem autorização |
| Bull Rural (BR) | `bullrural.com.br` → Supabase público `ads` | HTTP 200; 160 anúncios com `quantity`/`weight`/`price`/`location` | 12 (amostra) | — | preço do anúncio não deixa claro se é por cabeça ou total do lote (não inventar unidade); API não documentada + anon key de terceiro | aguarda esclarecimento/autorização |
| CompraBoi (BR) | `compraboi.com.br` | DNS não resolve (`000`) | 0 | 0 | — | inexistente |

> O Tropeando foi executado no pipeline (`--offline --dry-run` e `--online --dry-run`,
> 6 → 6, 0 descartes). As demais linhas da tabela são inspeção direta (HTTP/Playwright) do
> HTML/JSON publicado — nenhuma delas foi adaptada/enabled.
>
> **Diagnóstico de `parse_error`:** respostas JSON expõem `HTTP <status>`, `content-type` e
> prévia do corpo (`JsonParseError`) no log — ex.: `HTTP 200 text/html (HTML/SPA)` quando o
> endpoint devolve o shell do SPA. O conector normaliza a URL configurada (raiz, `/subastas`
> ou `/api`) para `<origin>/api` e envia `Accept/Origin/Referer` do SPA. Se nenhuma fonte
> coletar com sucesso, `expireStale` e `price_history` não gravam nada.
>
> `sources.json` segue com **8 fontes, 0 habilitadas** (as 7 `example.com` originais intactas +
> `tropeando-py` com URL real validada e `enabled:false`). Nada roda no agendamento sem
> `INGEST_ENABLED=true` e nenhum `--write` é executado sem `APROVADO_WRITE <connectors>`.

### Relatório por fonte (`outcome`)

Cada conector é julgado só pelos próprios erros/descartes (uma fonte que cai
não derruba as outras). O CLI e o log JSON trazem `outcome`:

| `outcome` | Significado |
| --- | --- |
| `ok` | coletou, normalizou e (simularia) gravar sem erro |
| `descartados` | rodou tudo, mas houve descarte de qualidade (ex.: preço ausente) |
| `parcial` | parte coletada/normalizada, parte falhou ou foi descartada |
| `bloqueada` | 401/403/robots.txt/permissão negada |
| `timeout` | estourou `ARROBOI_CONNECTOR_TIMEOUT_MS` |
| `parse_error` | HTML/JSON mudou de formato, JSON inválido ou HTML inicial vazio |
| `erro` | outra falha (rede, 429 esgotado, 5xx) |

### Manifesto externo (`ARROBOI_SOURCES_MANIFEST`)

Para declarar/ligar fontes sem editar `sources.json`, aponte a env para um JSON
com o mesmo formato (`{ "sources": [ … ] }`). Ele passa **pelas mesmas
validações** e pelo **mesmo bloqueio de placeholder** — um manifesto com
`example.com` continua `fora: placeholder_url`, e entradas inválidas aparecem em
“Problemas no registry”. Use só com URLs reais e autorizadas.

- Um manifesto com o **mesmo `id`** de uma fonte do repo **substitui** aquela
  entrada (é o jeito de ligar `enabled: true` sem editar o `sources.json`) — e
  continua sujeito ao bloqueio de placeholder.
- O CLI carrega `ingestion/.env` automaticamente (se existir), sem sobrescrever
  variáveis já definidas no ambiente. Em CI (sem `.env`) valem só as envs do
  workflow.
- `--check` separa **BLOQUEADA (sem URL real)** de **DESATIVADA (registry)**:

  | status | significado |
  | --- | --- |
  | `PRONTA` | tem URL real (env ou `baseUrl`), adaptador e está habilitada |
  | `BLOQUEADA (sem URL real)` | habilitada/pedida, mas a URL ainda é placeholder |
  | `DESATIVADA (registry)` | `enabled: false` e nenhuma env com URL real foi definida |
  | `PRONTA c/ --browser` | SPA: só roda com `--browser` (Playwright) |

### `price_history`: consolidação mensal

`LotRepository.syncPriceHistory()` agrega os lotes ativos dos últimos 12 meses
por `(country_code, state, category, month)` — média de `price_brl_est` e do
preço local, moeda predominante, `sample_size` — e faz upsert no fim de cada
execução. O banco tem `unique (country_code, state, category, month)`, então
rodar de novo atualiza a linha em vez de duplicar. Em `--dry-run` só lê e
informa quantas linhas seriam gravadas; lotes “a combinar” e inativos ficam fora.

### Triagem por fonte (antes de definir a URL real)

Pedir/confirmar com cada parceiro, nesta ordem — **nada de adivinhar URL ou
endpoint**:

1. **Formato e endpoint**: URL exata da listagem (HTML, JSON ou RSS), se a API é
   oficial/documentada, método e headers exigidos (ex.: `X-Requested-With`) e se
   há chave/token.
2. **Paginação**: parâmetro (`?pagina=`, `?page=`, cursor), tamanho da página e
   total máximo de itens por coleta.
3. **Bloqueio e limites**: `robots.txt` do domínio, rate limit documentado,
   exigência de `User-Agent`/contato, se há 403/Cloudflare/WAF.
4. **Termos de uso**: autorização formal para reaproveitar os dados, atribuição
   exigida (nome/fonte/link), restrição de imagem (não copiar fotos sem licença).
5. **Mapeamento de campos**: id externo estável, título, descrição, raça,
   categoria/fase (cria/recria/engorda, leiteira, matrizes, sêmen/reprodutor),
   sexo, quantidade, peso (@ ou kg), idade, preço + moeda (BRL/USD/PYG) +
   unidade (cabeça/arroba/dose), cidade/UF-departamento, fazenda, leiloeira,
   nº do lote, data do evento, status (ao vivo/próximo/encerrado), link do
   anúncio e fotos.
6. **Validade**: data do leilão/expiração (para `event_at`/`expires_at`) e
   frequência de atualização.

### Source Intake Checklist (para adicionar leiloeiras/fazendas BR/PY)

Antes de ligar qualquer fonte nova, confirmar nesta ordem — se um item faltar, a
fonte fica `enabled: false` e o feed continua vazio de propósito:

| # | Item | Critério de aceite |
| --- | --- | --- |
| 1 | **URL real autorizada** | endpoint exato (listagem), permissão formal por escrito; nada de `example.com` |
| 2 | **Auth/robots** | `robots.txt` permite a rota; se exigir chave/token, cadastrar em secret (nunca no repo) |
| 3 | **Tipo de conteúdo** | `json` (API), `html` (estático, cheerio) ou `spa` (exige `--browser`/Playwright); anotar no `kind` do registry |
| 4 | **Lote com número e preço** | por item: `quantity` (>0), `price` + `currency` (`BRL`/`USD`/`PYG`) + `price_unit` (`arroba`/`cabeca`/`dose`) |
| 5 | **Localização** | cidade + UF (BR) ou distrito/departamento (PY) presentes no card |
| 6 | **Identidade estável** | `externalId` ou URL do anúncio (senão o dedupe cai no hash de título) |
| 7 | **Sem lote = agenda** | card só de evento (sem cabeças/preço) NÃO serve: vira `quantidade_invalida` no descarte |
| 8 | **Paginação/limites** | parâmetro de página, tamanho da página e teto por execução (`--limit`) |
| 9 | **Frequência** | `scheduleGroup` (`daily`/`auctions`/`weekly`) coerente com a atualização da fonte |
| 10 | **Amostra limpa** | `--online --dry-run --limit=15` com `normalizados > 0` e descartes explicados ⇒ aí sim `APROVADO_WRITE` |

Critério de saída (o que destrava o feed): pelo menos uma fonte com
`normalizados > 0`, preço/unidade coerentes e cidade/UF preenchidos — sem isso
`lots` permanece vazia e o `Mais → Diagnóstico do feed` explica o motivo.

**Trava de escrita:** nenhuma execução usa `--write` (ou `DRY_RUN=false`) sem
sign-off explícito `APROVADO_WRITE` registrado na aprovação do operador (dispatch
manual aprovado no GitHub Actions ou `.env` local autorizado). Até lá, todo run é
`--dry-run` e só gera relatório em `ingestion/logs/`.

### Plano de 3 ondas

- **Onda 1 — JSON/API simples** (`portal-pecuaria-br`, `regional-br-norte-mg-ne`,
  `ganadera-concepcion-py`): adapter JSON, sem paginação complexa, menor risco
  de parse. Ligar via env, rodar `--offline`, depois `--online --dry-run`, e só
  então `--write`.
- **Onda 2 — HTML estável** (`programa-leiloes-br`, `leiloeira-vale-parana-br`,
  `consignataria-del-este-py`): cheerio com seletores documentados; incluir
  paginação; validar `parse_error` no `outcome` quando o layout mudar.
- **Onda 3 — SPA/browser ou curadoria** (`feria-concepcion-py` com Playwright
  via `--browser`/`with_browser=true`) e, quando não houver autorização de
  fonte, curadoria/publicação direta pelo app (custo zero, sem scrape).

### Mídia de fallback e regra de substituição em `/media/`

`src/normalizers/media.ts` espelha `src/lib/media.ts` do app (mesmas pools,
mesma faixa de quantidade, mesmo FNV-1a): a chave é
`${source_id}:${externalId || rawUrl || title}` — reingerir o mesmo anúncio
mantém a capa, e títulos iguais não colidem.

Regra de substituição (não-destrutiva) do acervo `public/media/*.webp`:

1. **Nunca sobrescrever** um arquivo existente com outro conteúdo — o SW guarda
   `/media/*` em `arroboi-media-v1` (stale-while-revalidate) e o `_headers` usa
   `max-age=86400`, então o mesmo nome continua servindo a imagem antiga por
   pelo menos 1 visita (e o bump de versão do SW só limpa `SHELL_CACHE`).
2. Para trocar uma foto, publicar com **nome novo/versionado**
   (`nelore-lote-02.webp`, ou sufixo `-v2`) e apontar o pool para o novo nome.
3. Arquivos em `/assets/*` têm hash do Vite e são `immutable`: não são afetados.
4. Imagem remota (da fonte) não entra no cache do SW (cross-origin) e o
   `MediaImage` cai para `/media/fallback-gado.webp` em erro de carregamento.

### Observabilidade: `empty_source`

Fonte que responde 200 mas não rende item nenhum (`found = 0`, sem erro e sem
descarte) é reportada como **`partial` + `outcome=empty_source`** — nunca `ok`.
É o sinal de seletor quebrado; o log traz `nenhum item extraído da fonte`.

### Checklist: ativar 1 fonte por vez

1. `npm run ingest -- --check` — confirme adaptador, URL resolvida (env ou
   `baseUrl`), grupo e status (`fora: disabled` hoje). Nada de rede/banco aqui.
2. Escolha **uma** fonte e defina a env da tabela com a URL real e autorizada
   (ex.: `ARROBOI_SOURCE_PROGRAMA_LEILOES_URL=https://…`). Com URL real a fonte
   liga sozinha, sem editar o `sources.json` (`enabled: false` pode ficar).
3. `npm run ingest -- --check` de novo: a fonte escolhida deve aparecer como
   `PRONTA`; as outras continuam `fora: disabled` / `fora: placeholder_url`.
4. Ensaio com snapshot local (sem rede): `npx tsx src/cli.ts --offline
   --connector=<id> --limit=5`. Confira `encontrados/descartados` e os avisos de
   parsing. Se o layout do site mudou, é aqui que aparece.
5. Ensaio online **sem gravar**: `npx tsx src/cli.ts --online --dry-run
   --connector=<id> --limit=5`. Precisa terminar sem `erros` (robots/4xx/HTML
   vazio aparecem aqui). `--offline` lê snapshot; `--online --dry-run` já vai na
   internet.
6. Escrever (quando for a hora): `npx tsx src/cli.ts --online --write
   --connector=<id>` com `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`. Confira no
   log `modo=online · dryRun=não · supabase=service_role`.
7. No feed (`Mais → Diagnóstico do feed` / `?admin=1`) veja `lotes: N linha(s)`.
8. Só depois abra a próxima fonte (repetir 2→7). Fonte com `requiresBrowser`:
   usar `--browser` (ou `with_browser=true` no workflow), que é o único caso que
   instala o Playwright.
9. Reverter é só apagar a env (a fonte volta a `fora: disabled`) — nada de
   migração/banco nesta etapa.


