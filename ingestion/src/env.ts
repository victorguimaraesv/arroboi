import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Carrega `ingestion/.env` (se existir) para `process.env` **sem sobrescrever**
 * variáveis já definidas no ambiente.
 *
 * O `.env.example` manda copiar para `.env` e ligar fontes por
 * `ARROBOI_SOURCE_*_URL` / `ARROBOI_SOURCES_MANIFEST`; sem este loader esses
 * valores eram ignorados (o CLI só lia `process.env`). Em CI não há `.env`,
 * então o comportamento continua sendo o das envs do workflow.
 */
export function loadDotEnv(file = path.resolve(process.cwd(), '.env')): number {
  if (!existsSync(file)) return 0;
  let loaded = 0;
  let content: string;
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    return 0;
  }
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
      loaded += 1;
    }
  }
  return loaded;
}
