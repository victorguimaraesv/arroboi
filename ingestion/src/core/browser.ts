import { Logger } from './logger';

/**
 * Fallback para páginas SPA/JS. O Playwright é opcional:
 *   cd ingestion && npm i -D playwright && npx playwright install chromium
 * Sem ele, lançamos um erro claro em vez de retornar dados vazios.
 */
export async function fetchRenderedHtml(url: string, log: Logger): Promise<string> {
  try {
    const moduleName = 'playwright';
    const playwright = (await import(moduleName)) as {
      chromium: {
        launch: (options?: Record<string, unknown>) => Promise<{
          newPage: (options?: Record<string, unknown>) => Promise<{
            goto: (url: string, options?: Record<string, unknown>) => Promise<unknown>;
            waitForTimeout: (ms: number) => Promise<void>;
            content: () => Promise<string>;
          }>;
          close: () => Promise<void>;
        }>;
      };
    };
    const browser = await playwright.chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({
        userAgent:
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36 ArroboiBot/1.0',
        locale: 'pt-BR',
      });
      await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
      await page.waitForTimeout(1200);
      const html = await page.content();
      log.info(`Playwright renderizou ${url} (${html.length} bytes)`);
      return html;
    } finally {
      await browser.close();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Página SPA requer Playwright. Instale com "npm i -D playwright" no diretório ingestion. Detalhe: ${message}`,
    );
  }
}
