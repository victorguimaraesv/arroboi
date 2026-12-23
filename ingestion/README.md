# Arroboi — pipeline de ingestão (BR + PY)

Pipeline modular para alimentar o Arroboi com lotes de leiloeiras, consignatárias e
portais de venda direta do **Brasil** e do **Paraguai**, sem acoplar o frontend.

```
ingestion/
├── connectors/
│   ├── br/   programa-leiloes (HTML), leiloeira-vale-parana (HTML paginado), portal-pecuaria (JSON)
│   └── py/   consignataria-del-este (HTML ES), ganadera-concepcion (JSON), feria-concepcion (SPA → Playwright)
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
| `ARROBOI_LOG_DIR=logs` | diretório dos logs JSON |
| `ARROBOI_DEBUG=1` | log detalhado |

## Testes rápidos

```bash
npm run typecheck                 # TypeScript estrito
npm run ingest:dry                # pipeline completo offline
```
