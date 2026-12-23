import { load } from 'cheerio';
import type { RawLot } from '../../types';
import { readSeed } from '../seeds';
import type { Connector, ConnectorContext } from '../types';

/** Quantas páginas de dia (`/agenda/dd-mm-yyyy`) o fetcher abre por execução. */
const MAX_DAY_PAGES = Math.max(1, Number(process.env.ARROBOI_PL_MAX_DAYS ?? 2));

/**
 * Programa Leilões (BR) — agenda de leilões em HTML estático.
 *
 * Fluxo real (verificado em 23/12/2026):
 *  1. `/agenda` é só o calendário: cada `li.leilao > a[href="/agenda/dd-mm-yyyy"]`
 *     aponta para o dia com leilões;
 *  2. a página do dia traz `.leiloes-area ul li` com `.informacoes .titulo`,
 *     `.categoria`, `.cidade` ("Londrina - PR"), `.hora-tempo` e o link
 *     `/agenda/leilao/<id>-slug`.
 *
 * O parser aceita também o layout antigo (`article.lot-card`), que é o do
 * snapshot offline — por isso o fixture continua verde.
 *
 * Cards de agenda NÃO publicam preço nem quantidade de cabeças: entram como
 * `priceOnRequest` ("a combinar") e o normalizador descarta com motivo
 * explícito (`quantidade_invalida`) — nunca inventamos número.
 */
export const programaLeiloes: Connector = {
  name: 'programa-leiloes-br',
  countryCode: 'BR',
  kind: 'html',
  sourceUrl: 'https://programa-leiloes.example.com.br/lotes',
  seedFile: 'br/programa-leiloes.html',

  async fetcher(ctx: ConnectorContext): Promise<RawLot[]> {
    if (ctx.offline) {
      return parseProgramaLeiloes(await readSeed(this.seedFile));
    }

    const agenda = await ctx.http.getText(this.sourceUrl);
    const days = agendaDayLinks(agenda);
    const lots: RawLot[] = [];

    for (const href of days) {
      const url = new URL(href, this.sourceUrl).toString();
      try {
        const html = await ctx.http.getText(url);
        lots.push(...parseAgendaDay(html, { baseUrl: this.sourceUrl, day: href }));
      } catch (error) {
        // Um dia com erro não derruba a fonte inteira.
        ctx.log.warn(
          `dia ${href} falhou: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // URL já apontando para um dia (sem calendário): tenta o próprio HTML.
    if (!days.length) lots.push(...parseAgendaDay(agenda, { baseUrl: this.sourceUrl }));

    return lots;
  },
};

/** Links `/agenda/dd-mm-yyyy` do calendário, do dia mais próximo para frente. */
export function agendaDayLinks(html: string, limit = MAX_DAY_PAGES): string[] {
  const $ = load(html);
  const found = new Map<string, number>();
  $('li.leilao a[href], .dias li a[href], a[href*="/agenda/"]').each((_index, element) => {
    const href = $(element).attr('href') ?? '';
    const match = /^\/agenda\/(\d{2})-(\d{2})-(\d{4})$/.exec(href);
    if (!match) return;
    const [, dd, mm, yyyy] = match;
    found.set(href, Date.parse(`${yyyy}-${mm}-${dd}T00:00:00Z`));
  });
  const today = Date.now() - 86_400_000; // tolera fuso: ontem entra como "próximo"
  const sorted = [...found.entries()].sort((a, b) => a[1] - b[1]);
  const upcoming = sorted.filter(([, time]) => time >= today);
  return (upcoming.length ? upcoming : sorted).slice(0, limit).map(([href]) => href);
}

/**
 * Página de um dia da agenda → RawLot[].
 * Selectors: `.leiloes-area li` (layout atual) com fallback para `li.shop`.
 */
export function parseAgendaDay(
  html: string,
  options: { baseUrl?: string; day?: string } = {},
): RawLot[] {
  const $ = load(html);
  const lots: RawLot[] = [];
  const cards = $('.leiloes-area li, li.shop');

  cards.each((_index, element) => {
    const card = $(element);
    const title = text(card, '.informacoes .titulo') || text(card, '.titulo');
    if (!title) return;

    const anchor = card.find('a[href*="/agenda/leilao/"]').first();
    const href = anchor.attr('href') ?? card.find('a[href]').first().attr('href') ?? '';
    const idMatch = /\/agenda\/leilao\/(\d+)/.exec(href);
    const cityState = text(card, '.informacoes .cidade') || text(card, '.cidade');
    const [cityRaw, stateRaw] = splitCityState(cityState);
    const hour = text(card, '.hora-tempo');
    const category = text(card, '.informacoes .categoria') || text(card, '.categoria');
    const venue = text(card, '.informacoes .local') || text(card, '.local');
    const dayIso = dayToIso(options.day, hour);

    lots.push({
      externalId: idMatch?.[1],
      title,
      description: [category, hour && `início ${hour}`, cityState].filter(Boolean).join(' • '),
      breed: undefined,
      category: category || undefined,
      sex: undefined,
      quantity: undefined,
      weightKg: undefined,
      ageLabel: undefined,
      price: undefined,
      // Agenda não publica preço: "a combinar" (não inventamos valor).
      priceOnRequest: true,
      priceUnit: undefined,
      currency: 'BRL',
      city: cityRaw || undefined,
      state: stateRaw || undefined,
      country: 'BR',
      farmName: undefined,
      auctionHouse: venue || 'Programa Leilões',
      lotNumber: idMatch?.[1],
      auctionStatus: statusFor(dayIso),
      sourceType: 'leilao',
      mediaUrls: [],
      healthNotes: undefined,
      rawUrl: href ? absolute(href, options.baseUrl) : undefined,
      rawDate: dayIso,
    });
  });

  return lots;
}

/**
 * Layout antigo/fixture (`article.lot-card`) + cards da agenda, no mesmo passo.
 * O fixture offline usa `article.lot-card`; a página real usa `.leiloes-area li`.
 */
export function parseProgramaLeiloes(html: string): RawLot[] {
  const $ = load(html);
  const lots: RawLot[] = [];

  $('article.lot-card').each((_index, element) => {
    const card = $(element);
    const title = card.find('.lot-title').text().trim();
    if (!title) return;

    lots.push({
      externalId: card.attr('data-lot-id') ?? undefined,
      title,
      description: card.find('.lot-description').text().trim(),
      breed: card.find('.lot-breed').text().trim() || undefined,
      category: card.find('.lot-category').text().trim() || undefined,
      sex: card.find('.lot-sex').text().trim() || undefined,
      quantity: card.find('.lot-quantity').text().trim() || undefined,
      weightKg: card.find('.lot-weight').text().trim() || undefined,
      ageLabel: card.find('.lot-age').text().trim() || undefined,
      price: card.find('.lot-price').text().trim() || undefined,
      priceUnit: card.find('.lot-price-unit').text().trim() || undefined,
      currency: card.find('.lot-currency').text().trim() || 'BRL',
      city: card.find('.lot-city').text().trim() || undefined,
      state: card.find('.lot-state').text().trim() || undefined,
      country: 'BR',
      farmName: card.find('.lot-farm').text().trim() || undefined,
      auctionHouse: card.find('.lot-auctioneer').text().trim() || 'Programa Leilões',
      lotNumber: card.find('.lot-number').text().replace('#', '').trim() || undefined,
      auctionStatus: card.find('.lot-status').text().trim() || undefined,
      sourceType: 'leilao',
      mediaUrls: card
        .find('img.lot-photo')
        .map((_i, img) => $(img).attr('src') ?? '')
        .get()
        .filter(Boolean),
      healthNotes: card.find('.lot-health').text().trim() || undefined,
      rawUrl: card.find('a.lot-link').attr('href') ?? undefined,
      rawDate: card.attr('data-published-at') ?? undefined,
    });
  });

  if (!lots.length) lots.push(...parseAgendaDay(html));
  return lots;
}

function text(
  node: { find(selector: string): { first(): { text(): string } } },
  selector: string,
): string {
  return node.find(selector).first().text().replace(/\s+/g, ' ').trim();
}

/** "Londrina - PR" → ["Londrina", "PR"]; também aceita "Londrina/PR". */
function splitCityState(value: string): [string, string] {
  if (!value) return ['', ''];
  const parts = value.split(/\s*[-/]\s*/).filter(Boolean);
  if (parts.length < 2) return [parts[0] ?? '', ''];
  const state = parts[parts.length - 1] ?? '';
  return [parts.slice(0, -1).join(' '), /^[A-Za-z]{2}$/.test(state) ? state.toUpperCase() : ''];
}

function dayToIso(day: string | undefined, hour: string | undefined): string | undefined {
  const match = day ? /(\d{2})-(\d{2})-(\d{4})/.exec(day) : null;
  if (!match) return undefined;
  const [, dd, mm, yyyy] = match;
  const time = /^(\d{1,2}):(\d{2})/.exec(hour ?? '');
  const hh = time ? String(Math.min(23, Number(time[1]))).padStart(2, '0') : '12';
  const min = time ? time[2] : '00';
  return new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:00-04:00`).toISOString();
}

function statusFor(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const when = Date.parse(iso);
  if (Number.isNaN(when)) return undefined;
  const now = Date.now();
  if (when + 6 * 3600_000 < now) return 'closed';
  if (when <= now) return 'live';
  return 'upcoming';
}

function absolute(href: string, baseUrl: string | undefined): string {
  if (/^https?:\/\//i.test(href)) return href;
  try {
    return new URL(href, baseUrl ?? 'https://programaleiloes.com/agenda').toString();
  } catch {
    return href;
  }
}
