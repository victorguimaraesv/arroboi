/**
 * Node 18 não expõe `File` global, mas o undici (usado pelo supabase-js) exige.
 * Este polyfill precisa ser o PRIMEIRO import do CLI.
 */
import { File as NodeFile } from 'node:buffer';
import { loadDotEnv } from './env';

// `.env` local (copiado do `.env.example`) vale para ARROBOI_SOURCE_*_URL e
// ARROBOI_SOURCES_MANIFEST. Não sobrescreve nada já definido no ambiente e é
// no-op em CI (onde não existe `.env`).
loadDotEnv();

const globalScope = globalThis as typeof globalThis & { File?: typeof globalThis.File };
if (typeof globalScope.File === 'undefined') {
  globalScope.File = NodeFile as unknown as typeof globalThis.File;
}

export {};
