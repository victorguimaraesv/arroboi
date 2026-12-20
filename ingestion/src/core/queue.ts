import { Logger } from './logger';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  label?: string;
}

/**
 * Executa uma tarefa com retry exponencial + jitter.
 * Usado tanto por requisições quanto por conectores inteiros.
 */
export async function withRetry<T>(
  task: () => Promise<T>,
  log: Logger,
  options: RetryOptions = {},
): Promise<T> {
  const retries = options.retries ?? 3;
  const base = options.baseDelayMs ?? 500;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (attempt === retries) break;
      const delay = Math.min(10_000, base * 2 ** attempt) + Math.random() * 200;
      log.warn(
        `${options.label ?? 'tarefa'} falhou (tentativa ${attempt + 1}/${retries + 1}); retry em ${Math.round(
          delay,
        )}ms`,
      );
      await sleep(delay);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('falha desconhecida');
}

/** Processa itens com concorrência limitada, preservando a ordem dos resultados. */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await mapper(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}
