import { CONFIG } from '../config';
import { Logger } from './logger';
import { RobotsCache } from './robots';

export class RobotsDisallowedError extends Error {
  constructor(url: string) {
    super(`robots.txt bloqueia ${url}`);
    this.name = 'RobotsDisallowedError';
  }
}

/**
 * Resposta 2xx/3xx de um endpoint JSON que veio em HTML/texto (ex.: SPA shell
 * `<html>` ou página de WAF). Carrega status HTTP + content-type + prévia do
 * corpo para o diagnóstico aparecer no log da ingestão sem adivinhação.
 */
export class JsonParseError extends Error {
  constructor(
    readonly url: string,
    readonly status: number,
    readonly contentType: string,
    readonly bodyPreview: string,
    cause?: unknown,
  ) {
    const ct = contentType || 'ausente';
    const kind = /text\/html/i.test(contentType) || /^</.test(bodyPreview) ? ' (HTML/SPA)' : '';
    super(
      `Resposta não-JSON (JSON inválido) de ${url} — HTTP ${status}, content-type=${ct}${kind}: ${JSON.stringify(
        bodyPreview,
      )}`,
    );
    this.name = 'JsonParseError';
    if (cause !== undefined) (this as { cause?: unknown }).cause = cause;
  }
}

interface HttpTextResult {
  url: string;
  status: number;
  contentType: string;
  text: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Cliente HTTP educado: rotação de User-Agent, rate limit por domínio,
 * respeito a robots.txt e retry com backoff exponencial + jitter.
 */
export class HttpClient {
  private robots = new RobotsCache();
  private lastHit = new Map<string, number>();

  constructor(private readonly log: Logger) {}

  private pickUserAgent(): string {
    return CONFIG.userAgents[Math.floor(Math.random() * CONFIG.userAgents.length)];
  }

  private async throttle(domain: string, minDelayMs: number): Promise<void> {
    const last = this.lastHit.get(domain) ?? 0;
    const wait = last + minDelayMs - Date.now();
    if (wait > 0) await sleep(wait);
    this.lastHit.set(domain, Date.now());
  }

  private async request(
    url: string,
    init: { method?: string; headers?: Record<string, string>; body?: string },
    options: { respectRobots?: boolean; headers?: Record<string, string> } = {},
  ): Promise<HttpTextResult> {
    const respectRobots = options.respectRobots ?? true;
    const userAgent = this.pickUserAgent();
    const domain = new URL(url).host;

    if (respectRobots) {
      const check = await this.robots.check(url, userAgent);
      if (!check.allowed) throw new RobotsDisallowedError(url);
      await this.throttle(domain, Math.max(CONFIG.minDelayMs, check.crawlDelayMs));
    } else {
      await this.throttle(domain, CONFIG.minDelayMs);
    }

    let lastError: unknown;
    for (let attempt = 0; attempt <= CONFIG.maxRetries; attempt += 1) {
      try {
        const response = await fetch(url, {
          method: init.method ?? 'GET',
          headers: {
            'User-Agent': userAgent,
            Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
            'Accept-Language': 'pt-BR,pt;q=0.9,es;q=0.8,en;q=0.6',
            ...(init.headers ?? {}),
            ...(options.headers ?? {}),
          },
          body: init.body,
          signal: AbortSignal.timeout(CONFIG.requestTimeoutMs),
          redirect: 'follow',
        });
        const contentType = response.headers.get('content-type') ?? '';

        if (response.status === 429 || response.status >= 500) {
          throw new Error(
            `HTTP ${response.status}${contentType ? ` (${contentType})` : ''} em ${url}`,
          );
        }
        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status}${contentType ? ` (${contentType})` : ''} em ${url}`,
          );
        }
        const text = await response.text();
        this.log.debug(
          `${init.method ?? 'GET'} ${url} ok (HTTP ${response.status}, ${
            contentType || 'sem content-type'
          }, ${text.length} bytes)`,
        );
        return { url, status: response.status, contentType, text };
      } catch (error) {
        lastError = error;
        const isLast = attempt === CONFIG.maxRetries;
        const status = error instanceof Error ? /HTTP 4\d\d/.test(error.message) : false;
        if (isLast || status) break;
        const backoff = Math.min(8000, 400 * 2 ** attempt) + Math.random() * 250;
        this.log.warn(
          `falha ao buscar ${url} (tentativa ${attempt + 1}/${CONFIG.maxRetries + 1}); retry em ${Math.round(
            backoff,
          )}ms`,
        );
        await sleep(backoff);
      }
    }
    throw lastError instanceof Error ? lastError : new Error(`falha ao buscar ${url}`);
  }

  /** Faz o parse do JSON expondo HTTP status + content-type quando falhar. */
  private parseJson<T>(result: HttpTextResult, method: string): T {
    try {
      return JSON.parse(result.text) as T;
    } catch (error) {
      const preview = result.text.trim().replace(/\s+/g, ' ').slice(0, 180);
      const wrapped = new JsonParseError(
        result.url,
        result.status,
        result.contentType,
        preview,
        error,
      );
      this.log.warn(`${method} ${result.url} → ${wrapped.message}`);
      throw wrapped;
    }
  }

  async getText(
    url: string,
    options: { respectRobots?: boolean; headers?: Record<string, string> } = {},
  ): Promise<string> {
    const result = await this.request(url, {}, options);
    return result.text;
  }

  async getJson<T>(url: string, options?: { headers?: Record<string, string> }): Promise<T> {
    const result = await this.request(url, { headers: { Accept: 'application/json' } }, options);
    return this.parseJson<T>(result, 'GET');
  }

  /**
   * POST JSON (ex.: filtro de período do SPA do Tropeando). Passa pelas mesmas
   * travas do GET: robots.txt, rate limit por domínio, timeout e retry.
   */
  async postJson<T>(
    url: string,
    payload: unknown,
    options: { headers?: Record<string, string> } = {},
  ): Promise<T> {
    const result = await this.request(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      },
      options,
    );
    return this.parseJson<T>(result, 'POST');
  }
}
