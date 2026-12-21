/**
 * Node 18 não expõe `File` global, mas o undici (usado pelo supabase-js) exige.
 * Este polyfill precisa ser o PRIMEIRO import do CLI.
 */
import { File as NodeFile } from 'node:buffer';

const globalScope = globalThis as typeof globalThis & { File?: typeof globalThis.File };
if (typeof globalScope.File === 'undefined') {
  globalScope.File = NodeFile as unknown as typeof globalThis.File;
}

export {};
