import { rootLogger } from './logger';

const log = rootLogger.child('robots');

interface RobotsRules {
  disallow: string[];
  allow: string[];
  crawlDelayMs: number;
  fetchedAt: number;
}

/**
 * Cache de robots.txt por domínio. Regras do grupo `*` e de `ArroboiBot`.
 * Se o arquivo não existir (404), consideramos permitido — comportamento padrão da web.
 */
export class RobotsCache {
  private cache = new Map<string, RobotsRules>();

  private async fetchRules(origin: string, userAgent: string): Promise<RobotsRules> {
    const rules: RobotsRules = { disallow: [], allow: [], crawlDelayMs: 0, fetchedAt: Date.now() };
    try {
      const response = await fetch(`${origin}/robots.txt`, {
        headers: { 'User-Agent': userAgent, Accept: 'text/plain' },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return rules;
      const text = await response.text();
      let applies = false;
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.split('#')[0]?.trim() ?? '';
        if (!line) continue;
        const [rawKey, ...rest] = line.split(':');
        const key = rawKey?.toLowerCase().trim();
        const value = rest.join(':').trim();
        if (key === 'user-agent') {
          applies = value === '*' || /arroboi/i.test(value);
          continue;
        }
        if (!applies) continue;
        if (key === 'disallow' && value) rules.disallow.push(value);
        if (key === 'allow' && value) rules.allow.push(value);
        if (key === 'crawl-delay') {
          const seconds = Number(value);
          if (Number.isFinite(seconds)) rules.crawlDelayMs = Math.max(0, seconds * 1000);
        }
      }
      log.info(`robots.txt lido de ${origin} (${rules.disallow.length} bloqueios)`);
      return rules;
    } catch {
      return rules;
    }
  }

  async check(
    url: string,
    userAgent: string,
  ): Promise<{ allowed: boolean; crawlDelayMs: number }> {
    const origin = new URL(url).origin;
    let rules = this.cache.get(origin);
    if (!rules || Date.now() - rules.fetchedAt > 6 * 3600_000) {
      rules = await this.fetchRules(origin, userAgent);
      this.cache.set(origin, rules);
    }
    const path = new URL(url).pathname;
    const isAllowedByAllow = rules.allow.some((rule) => path.startsWith(rule));
    const isBlocked = rules.disallow.some((rule) => rule !== '/' && path.startsWith(rule));
    return { allowed: isAllowedByAllow || !isBlocked, crawlDelayMs: rules.crawlDelayMs };
  }
}
