// Resumo legível da última execução da ingestão no GitHub Actions.
// Lê o log JSON mais recente de ARROBOI_LOG_DIR (padrão: logs) e escreve um
// bloco Markdown em $GITHUB_STEP_SUMMARY (ou no stdout, se rodado à mão).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const dir = process.env.ARROBOI_LOG_DIR || 'logs';
let file = null;
try {
  file =
    readdirSync(dir)
      .filter((name) => /^run-.*\.json$/.test(name))
      .sort()
      .pop() || null;
} catch {
  file = null;
}

const out = [];
const push = (line = '') => out.push(line);
const emit = () => {
  const text = out.join('\n') + '\n';
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, text, { flag: 'a' });
  else process.stdout.write(text);
};

if (!file) {
  push('## Ingestão BR+PY');
  push('');
  push('Nenhum log de execução encontrado em `' + dir + '` — nada foi executado (fontes fora ou erro antes do run).');
  emit();
  process.exit(0);
}

const log = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
const results = Array.isArray(log.results) ? log.results : [];
const skipped = Array.isArray(log.skipped) ? log.skipped : [];
const totals = log.totals || {};

push('## Ingestão BR+PY — resumo');
push('');
push(
  `modo: **${log.offline ? 'offline (snapshots)' : 'online'}** · dry_run: **${log.dry_run ? 'sim' : 'não'}** · supabase: **${log.supabase}** · log: \`${file}\``,
);
push('');
push('| fonte | país | encontrados | novos | atualizados | descartados | erros | status | motivo |');
push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const result of results) {
  push(
    `| ${result.connector} | ${result.country_code} | ${result.items_found} | ${result.items_inserted} | ${result.items_updated} | ${result.items_dropped} | ${result.errors?.length ?? 0} | ${result.status} | ${result.outcome ?? '-'} |`,
  );
}
if (!results.length) push('| (nenhuma fonte executada) | | | | | | | | |');
push('');
push(
  `Totais: encontrados **${totals.found ?? 0}** · novos **${totals.inserted ?? 0}** · atualizados **${totals.updated ?? 0}** · descartados **${totals.dropped ?? 0}** · erros **${totals.errors ?? 0}** · falhas **${totals.failed ?? 0}**`,
);
if (log.expired) push(`Lotes vencidos desativados: **${log.expired}**`);
if (log.price_history) {
  push(
    `price_history: **${log.price_history.rows ?? 0}** linha(s) mensais ${log.price_history.written ? 'gravadas' : 'simuladas (dry-run)'}`,
  );
}

const withErrors = results.filter((result) => result.errors?.length);
if (withErrors.length) {
  push('');
  push('### Erros por fonte');
  for (const result of withErrors) {
    push(`- **${result.connector}**: ${result.errors.join(' | ')}`);
  }
}

if (skipped.length) {
  push('');
  push('### Fontes fora desta execução');
  for (const item of skipped) push(`- \`${item.id}\` — ${item.reason}: ${item.detail}`);
}

emit();
