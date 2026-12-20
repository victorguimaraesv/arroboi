import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ConnectorContext } from './types';

export const SEEDS_ROOT = path.resolve('seeds');

export function seedPath(file: string): string {
  return path.join(SEEDS_ROOT, file);
}

export async function readSeed(file: string): Promise<string> {
  return readFile(seedPath(file), 'utf8');
}

export async function readSeedJson<T>(file: string): Promise<T> {
  return JSON.parse(await readSeed(file)) as T;
}

export function createSeedPathResolver(): ConnectorContext['seedPath'] {
  return seedPath;
}
