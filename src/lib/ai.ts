import type {
  AiAnswer,
  AiToolTrace,
  CountryCode,
  Lot,
  LotCategory,
  LocationFilter,
  PricePoint,
} from '../types';
import { filterLots, lotDistanceKm } from './geo';
import { formatMoney, normalizeText } from './format';

export interface AiTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolCalls?: AiToolTrace[];
  lots?: Lot[];
  source?: 'openai' | 'local';
  created_at: string;
}

const AI_KEY = (import.meta.env.VITE_AI_API_KEY as string | undefined)?.trim();
const AI_MODEL = (import.meta.env.VITE_AI_MODEL as string | undefined) ?? 'gpt-4o-mini';
const AI_BASE_URL =
  (import.meta.env.VITE_AI_BASE_URL as string | undefined) ?? 'https://api.openai.com/v1';

export const AI_REMOTE_ENABLED = Boolean(AI_KEY);

export const AI_EXAMPLE_PROMPT =
  'Encontre lotes de bezerros Nelore até 150 km daqui com frete estimado.';

const CATEGORY_ALIASES: Record<string, LotCategory> = {
  bezerro: 'bezerro',
  bezerros: 'bezerro',
  desmama: 'desmama',
  garrote: 'confinamento',
  garrotes: 'confinamento',
  novilho: 'novilho',
  novilhos: 'novilho',
  novillo: 'novilho',
  novillos: 'novilho',
  novilha: 'novilha',
  novilhas: 'novilha',
  novilhas_reproducao: 'novilha',
  boi: 'boi_gordo',
  bois: 'boi_gordo',
  gordo: 'boi_gordo',
  vaca: 'vaca_invernada',
  vacas: 'vaca_invernada',
  matrizes: 'vaca_invernada',
  touro: 'touro_po',
  touros: 'touro_po',
  po: 'touro_po',
  confinamento: 'confinamento',
  terminacao: 'confinamento',
};

const STATE_HINTS: { code: string; country: CountryCode; terms: string[] }[] = [
  { code: 'MS', country: 'BR', terms: ['ms', 'mato grosso do sul', 'campo grande', 'terenos', 'dourados'] },
  { code: 'MT', country: 'BR', terms: ['mt', 'mato grosso', 'caceres', 'cuiaba'] },
  { code: 'GO', country: 'BR', terms: ['go', 'goias', 'rio verde'] },
  { code: 'PR', country: 'BR', terms: ['pr', 'parana', 'maringa'] },
  { code: 'SP', country: 'BR', terms: ['sp', 'sao paulo', 'aracatuba'] },
  { code: 'MG', country: 'BR', terms: ['mg', 'minas gerais'] },
  { code: 'Amambay', country: 'PY', terms: ['amambay', 'pedro juan caballero', 'pjc'] },
  { code: 'Concepción', country: 'PY', terms: ['concepcion'] },
  { code: 'Boquerón', country: 'PY', terms: ['boqueron', 'loma plata', 'filadelfia', 'chaco'] },
  {
    code: 'Presidente Hayes',
    country: 'PY',
    terms: ['presidente hayes', 'pozo colorado'],
  },
  { code: 'Central', country: 'PY', terms: ['central', 'asuncion'] },
  { code: 'Alto Paraná', country: 'PY', terms: ['alto parana', 'ciudad del este'] },
  { code: 'Canindeyú', country: 'PY', terms: ['canindeyu', 'salto del guaira'] },
];

export function estimateFreight(input: {
  km: number;
  heads: number;
  crossesBorder?: boolean;
}): { perHeadBrl: number; totalBrl: number; note: string } {
  const km = Math.max(0, Math.round(input.km));
  const heads = Math.max(1, Math.round(input.heads));
  if (km <= 10) {
    return {
      perHeadBrl: 0,
      totalBrl: 0,
      note: 'Lote na mesma praça: frete local/retirada deve ser combinado direto com o vendedor.',
    };
  }
  const base = km * 1.65;
  const volumeDiscount = heads >= 100 ? 0.88 : heads >= 40 ? 0.94 : 1;
  const border = input.crossesBorder ? 34 : 0;
  const perHeadBrl = Math.round((base * volumeDiscount + border) / 5) * 5;
  return {
    perHeadBrl,
    totalBrl: perHeadBrl * heads,
    note: `Base R$ 1,65/km por cabeça, desconto de volume e taxa documental ${
      input.crossesBorder ? 'BR/PY' : 'doméstica'
    }. Estimativa, não inclui GTA/SENACSA.`,
  };
}

export function regionAverage(
  priceHistory: PricePoint[],
  input: { country?: CountryCode; state?: string; category?: LotCategory },
): { avgBrl: number; currency: PricePoint['currency']; local: number; samples: number; label: string } | null {
  const filtered = priceHistory.filter(
    (point) =>
      (!input.country || point.country_code === input.country) &&
      (!input.state || point.state === input.state) &&
      (!input.category || point.category === input.category),
  );
  if (!filtered.length) return null;
  const recent = filtered.slice(-3);
  const avgBrl = Math.round(recent.reduce((sum, point) => sum + point.avg_price_brl, 0) / recent.length);
  const local = Math.round(recent.reduce((sum, point) => sum + point.avg_price_local, 0) / recent.length);
  const samples = recent.reduce((sum, point) => sum + point.sample_size, 0);
  const label = [input.state ?? 'Praça', input.category ?? 'geral'].filter(Boolean).join(' • ');
  return { avgBrl, currency: recent[0].currency, local, samples, label };
}

export function searchLotsForAi(
  lots: Lot[],
  location: LocationFilter,
  args: {
    query?: string;
    country?: CountryCode | 'ALL';
    state?: string;
    city?: string;
    category?: LotCategory;
    maxPriceBrl?: number;
    radiusKm?: number;
    limit?: number;
  },
): Lot[] {
  const scopeLocation: LocationFilter = args.radiusKm
    ? { ...location, scope: 'near', radiusKm: args.radiusKm }
    : location;

  const base = filterLots(lots, {
    query: args.query ?? '',
    country: args.country ?? 'ALL',
    category: args.category ?? 'all',
    sourceType: 'all',
    onlyActiveAuctions: false,
    maxPriceBrl: args.maxPriceBrl ?? null,
    location: scopeLocation,
  });

  const withOverrides = base.filter((lot) => {
    if (args.state && lot.state !== args.state) return false;
    if (args.city && normalizeText(lot.city) !== normalizeText(args.city)) return false;
    return true;
  });

  const pool = withOverrides.length ? withOverrides : base;
  return [...pool]
    .sort((a, b) => {
      const d = lotDistanceKm(a, location) - lotDistanceKm(b, location);
      if (Math.abs(d) > 5) return d;
      return Number(b.is_featured) - Number(a.is_featured);
    })
    .slice(0, args.limit ?? 5);
}
function detectCountry(q: string): CountryCode | 'ALL' | undefined {
  if (/\bparaguai|paraguay|\bpy\b|paraguaio/.test(q)) return 'PY';
  if (/\bbrasil|\bbr\b|brasileiro/.test(q)) return 'BR';
  return undefined;
}

function detectState(q: string): { code: string; country: CountryCode } | undefined {
  const found = STATE_HINTS.find((hint) => hint.terms.some((term) => q.includes(term)));
  return found ? { code: found.code, country: found.country } : undefined;
}

function detectCategory(q: string): LotCategory | undefined {
  const words = q.split(/[^a-z0-9]+/).filter(Boolean);
  for (const word of words) {
    if (CATEGORY_ALIASES[word]) return CATEGORY_ALIASES[word];
  }
  if (q.includes('novilhas') || q.includes('novillos')) return 'novilho';
  return undefined;
}

function parseMoney(raw: string): number | null {
  const clean = raw.replace(/\s/g, '').toLowerCase();
  const hasMil = /mil/.test(clean);
  const numeric = clean.replace(/[^\d.,]/g, '');
  if (!numeric) return null;
  let value: number;
  if (hasMil) {
    value = Number(numeric.replace(/\./g, '').replace(',', '.')) * 1000;
  } else if (/\.\d{3}(?:\.|$)/.test(numeric) || (numeric.includes('.') && numeric.includes(','))) {
    value = Number(numeric.replace(/\./g, '').replace(',', '.'));
  } else {
    value = Number(numeric.replace(',', '.'));
  }
  return Number.isFinite(value) ? value : null;
}

function detectMaxPriceBrl(q: string): number | null {
  const match =
    /(?:ate|até|max|maximo|máximo|abaixo de|budget|orcamento|orçamento)\s*(r\$|us\$|usd|\$|₲|gs)?\s*([\d.,]+(?:\s*mil)?)/.exec(
      q,
    );
  if (!match) return null;
  const value = parseMoney(match[2]);
  if (value === null) return null;
  const unit = match[1] ?? '';
  if (/us\$|usd|\$/.test(unit)) return Math.round(value * 5.45);
  if (/₲|gs/.test(unit)) return Math.round(value * 0.00074);
  return Math.round(value);
}

function detectRadius(q: string): number | undefined {
  const match = /(\d{2,4})\s*(?:km|quilometros|quilômetros)/.exec(q);
  return match ? Number(match[1]) : undefined;
}

function detectWeightRange(q: string): [number, number] | undefined {
  const match = /(\d+(?:[.,]\d+)?)\s*(?:a|-|ate|até)\s*(\d+(?:[.,]\d+)?)\s*@/.exec(q);
  if (!match) return undefined;
  return [Number(match[1].replace(',', '.')), Number(match[2].replace(',', '.'))];
}
const STOPWORDS = new Set([
  'mostre',
  'mostrar',
  'encontre',
  'encontrar',
  'quero',
  'queria',
  'preciso',
  'ver',
  'veja',
  'lista',
  'listar',
  'lotes',
  'lote',
  'gado',
  'bois',
  'cabecas',
  'cabeças',
  'para',
  'pelo',
  'pela',
  'com',
  'sem',
  'ate',
  'até',
  'sobre',
  'onde',
  'qual',
  'quais',
  'quanto',
  'esta',
  'está',
  'aqui',
  'daqui',
  'perto',
  'mim',
  'meu',
  'minha',
  'preco',
  'preço',
  'precos',
  'preços',
  'media',
  'média',
  'frete',
  'fretes',
  'vale',
  'disponivel',
  'disponível',
  'ativos',
  'ativo',
  'km',
  'mil',
]);

function extractQueryTerms(q: string): string {
  return q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word) && !/^\d+$/.test(word))
    .slice(0, 4)
    .join(' ');
}

export function localAnswer(params: {
  question: string;
  location: LocationFilter;
  lots: Lot[];
  priceHistory: PricePoint[];
}): AiAnswer {
  const { question, location, lots, priceHistory } = params;
  const q = normalizeText(question);
  const countryOverride = detectCountry(q);
  const stateHint = detectState(q);
  const category = detectCategory(q);
  const radius = detectRadius(q);
  const maxPriceBrl = detectMaxPriceBrl(q);
  const weightRange = detectWeightRange(q);
  const wantsFreight = /frete|freteiro|transporte|caminhao|caminhão/.test(q);
  const wantsAverage = /media|média|preco medio|preço médio|referencia|referência/.test(q);
  const nearMe = /perto de mim|daqui|aqui perto|proximo|próximo/.test(q);
  const country = countryOverride ?? (stateHint ? stateHint.country : undefined);
  const trace: AiToolTrace[] = [];

  const searchArgs = {
    query: extractQueryTerms(q),
    country,
    state: stateHint?.code,
    category,
    maxPriceBrl: maxPriceBrl ?? undefined,
    radiusKm: radius ?? (nearMe ? location.radiusKm : undefined),
    limit: 5,
  };

  let found = searchLotsForAi(lots, location, searchArgs);

  if (weightRange) {
    const [min, max] = weightRange;
    found = found.filter((lot) => {
      const arroba = lot.avg_weight_kg / 30;
      return arroba >= min - 0.4 && arroba <= max + 0.4;
    });
  }

  if (!found.length) {
    found = searchLotsForAi(lots, location, { ...searchArgs, query: '' });
  }
  if (!found.length) {
    found = searchLotsForAi(lots, location, {
      query: '',
      country,
      category,
      limit: 5,
    });
  }

  trace.push({
    name: 'search_lots',
    args: searchArgs as unknown as Record<string, unknown>,
    summary: `${found.length} lote(s) encontrado(s) com a localização ativa`,
  });

  const parts: string[] = [];
  const scopeBits: string[] = [];
  if (country) scopeBits.push(country === 'PY' ? 'Paraguai' : 'Brasil');
  if (stateHint) scopeBits.push(stateHint.code);
  if (category) scopeBits.push(category.replace('_', ' '));
  if (radius) scopeBits.push(`raio de ${radius} km`);
  const scopeText = scopeBits.length ? ` (${scopeBits.join(' • ')})` : '';

  if (!found.length) {
    parts.push(
      `Não encontrei lotes ativos com esses filtros${scopeText} agora. Tente ampliar o raio, remover o limite de preço ou buscar por outra categoria.`,
    );
  } else {
    parts.push(
      `Encontrei ${found.length} lote${found.length > 1 ? 's' : ''}${scopeText}. Os mais próximos da sua praça:`,
    );
    found.slice(0, 4).forEach((lot) => {
      const distance = lotDistanceKm(lot, location);
      parts.push(
        `• ${lot.title} — ${lot.city}/${lot.state} (${lot.country_code}) • ${Math.round(
          distance,
        )} km • ${formatMoney(lot.price, lot.currency)}/${
          lot.price_unit === 'arroba' ? '@' : 'cab.'
        }`,
      );
    });
  }

  const first = found[0];
  if (wantsFreight && first) {
    const crossesBorder =
      location.country !== 'ALL' ? first.country_code !== location.country : false;
    const freight = estimateFreight({
      km: lotDistanceKm(first, location),
      heads: first.quantity,
      crossesBorder,
    });
    trace.push({
      name: 'estimate_freight',
      args: { km: lotDistanceKm(first, location), heads: first.quantity },
      summary:
        freight.perHeadBrl > 0
          ? `${formatMoney(freight.perHeadBrl, 'BRL')}/cab. até ${first.city}`
          : 'retirada na mesma praça',
    });
    parts.push(
      freight.perHeadBrl > 0
        ? `Frete estimado para ${first.city}: ${formatMoney(
            freight.perHeadBrl,
            'BRL',
          )}/cab. (${formatMoney(freight.totalBrl, 'BRL')} para ${
            first.quantity
          } cab.). ${freight.note}`
        : `Frete: ${freight.note}`,
    );
  }

  if (wantsAverage) {
    const avg = regionAverage(priceHistory, {
      country: country === 'ALL' ? undefined : country ?? first?.country_code,
      state: stateHint?.code ?? first?.state,
      category: category ?? first?.category,
    });
    if (avg) {
      trace.push({
        name: 'get_region_average',
        args: { country: country ?? first?.country_code, state: stateHint?.code ?? first?.state },
        summary: `${formatMoney(avg.avgBrl, 'BRL')} médio (${avg.samples} amostras)`,
      });
      parts.push(
        `Preço médio de referência (${avg.label}, últimos 3 meses): ${formatMoney(
          avg.avgBrl,
          'BRL',
        )} por cabeça, ${avg.samples} amostras.`,
      );
    }
  }

  if (countryOverride && location.country !== 'ALL' && countryOverride !== location.country) {
    parts.push(
      `Ajustei o país da busca para ${
        countryOverride === 'PY' ? 'Paraguai' : 'Brasil'
      } conforme o seu pedido, mesmo com a praça ativa em ${location.label}.`,
    );
  }

  parts.push(
    'Negociação, documentação sanitária (GTA/laudos no BR, guias/SENACSA no PY), pagamento e frete são fechados direto com o vendedor ou a leiloeira oficial.',
  );

  return { text: parts.join('\n\n'), toolCalls: trace, lots: found.slice(0, 5), source: 'local' };
}

const TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'search_lots',
      description:
        'Busca lotes reais ativos de gado. Use a localização ativa por padrão e só faça override quando o usuário pedir explicitamente outro país/estado/cidade.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Termos livres (raça, palavra-chave).' },
          country: { type: 'string', enum: ['BR', 'PY', 'ALL'] },
          state: { type: 'string', description: 'UF no Brasil ou departamento no Paraguai.' },
          city: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'bezerro',
              'desmama',
              'boi_gordo',
              'novilho',
              'novilha',
              'vaca_invernada',
              'touro_po',
              'confinamento',
              'pequeno_lote',
            ],
          },
          max_price_brl: {
            type: 'number',
            description: 'Preço máximo estimado em BRL por cabeça.',
          },
          radius_km: { type: 'number' },
          limit: { type: 'number' },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'estimate_freight',
      description:
        'Estimativa de frete rodoviário por cabeça (BRL) a partir da praça ativa até o lote.',
      parameters: {
        type: 'object',
        properties: {
          km: { type: 'number' },
          heads: { type: 'number' },
          crosses_border: { type: 'boolean' },
        },
        required: ['km', 'heads'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_region_average',
      description: 'Preço médio de referência por praça/país/categoria nos últimos 3 meses.',
      parameters: {
        type: 'object',
        properties: {
          country: { type: 'string', enum: ['BR', 'PY'] },
          state: { type: 'string' },
          category: { type: 'string' },
        },
        additionalProperties: false,
      },
    },
  },
] as const;

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: unknown[];
  tool_call_id?: string;
}

function runTool(
  name: string,
  args: Record<string, unknown>,
  params: { location: LocationFilter; lots: Lot[]; priceHistory: PricePoint[] },
  trace: AiToolTrace[],
  collected: Lot[],
): unknown {
  if (name === 'search_lots') {
    const results = searchLotsForAi(params.lots, params.location, {
      query: typeof args.query === 'string' ? args.query : undefined,
      country: (args.country as CountryCode | 'ALL' | undefined) ?? undefined,
      state: typeof args.state === 'string' ? args.state : undefined,
      city: typeof args.city === 'string' ? args.city : undefined,
      category: args.category as LotCategory | undefined,
      maxPriceBrl: typeof args.max_price_brl === 'number' ? args.max_price_brl : undefined,
      radiusKm: typeof args.radius_km === 'number' ? args.radius_km : undefined,
      limit: typeof args.limit === 'number' ? args.limit : 5,
    });
    results.forEach((lot) => {
      if (!collected.some((item) => item.id === lot.id)) collected.push(lot);
    });
    trace.push({
      name: 'search_lots',
      args,
      summary: `${results.length} lote(s) retornado(s)`,
    });
    return results.map((lot) => ({
      id: lot.id,
      title: lot.title,
      country: lot.country_code,
      state: lot.state,
      city: lot.city,
      distance_km: lotDistanceKm(lot, params.location),
      price: lot.price,
      currency: lot.currency,
      unit: lot.price_unit,
      quantity: lot.quantity,
      avg_weight_kg: lot.avg_weight_kg,
      age_months: lot.age_months,
      source_type: lot.source_type,
      auction_status: lot.auction_status ?? null,
      freight_estimate_brl_per_head: lot.freight_brl_per_head ?? null,
    }));
  }
  if (name === 'estimate_freight') {
    const km = typeof args.km === 'number' ? args.km : 0;
    const heads = typeof args.heads === 'number' ? args.heads : 1;
    const crossesBorder = args.crosses_border === true;
    const estimate = estimateFreight({ km, heads, crossesBorder });
    trace.push({
      name: 'estimate_freight',
      args,
      summary: `${formatMoney(estimate.perHeadBrl, 'BRL')}/cab.`,
    });
    return estimate;
  }
  if (name === 'get_region_average') {
    const avg = regionAverage(params.priceHistory, {
      country: args.country as CountryCode | undefined,
      state: typeof args.state === 'string' ? args.state : undefined,
      category: args.category as LotCategory | undefined,
    });
    trace.push({
      name: 'get_region_average',
      args,
      summary: avg ? `${formatMoney(avg.avgBrl, 'BRL')} médio` : 'sem amostras',
    });
    return avg ?? { error: 'sem amostras para esses filtros' };
  }
  return { error: `ferramenta desconhecida: ${name}` };
}

export async function askArroboi(params: {
  question: string;
  location: LocationFilter;
  lots: Lot[];
  priceHistory: PricePoint[];
  history: AiTurn[];
}): Promise<AiAnswer> {
  if (!AI_REMOTE_ENABLED) {
    return localAnswer(params);
  }
  try {
    const trace: AiToolTrace[] = [];
    const collected: Lot[] = [];
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt(params.location) },
      ...params.history.slice(-6).map<ChatMessage>((turn) => ({
        role: turn.role,
        content: turn.text,
      })),
      { role: 'user', content: params.question },
    ];

    for (let step = 0; step < 3; step += 1) {
      const response = await fetch(`${AI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${AI_KEY}`,
        },
        body: JSON.stringify({
          model: AI_MODEL,
          messages,
          tools: TOOL_SCHEMAS,
          tool_choice: 'auto',
          temperature: 0.2,
          max_tokens: 500,
        }),
      });
      if (!response.ok) throw new Error(`AI HTTP ${response.status}`);
      const json = (await response.json()) as {
        choices?: {
          message?: {
            content?: string | null;
            tool_calls?: {
              id: string;
              function: { name: string; arguments: string };
            }[];
          };
        }[];
      };
      const message = json.choices?.[0]?.message;
      if (!message) throw new Error('AI sem resposta');

      if (message.tool_calls?.length) {
        messages.push({
          role: 'assistant',
          content: message.content ?? '',
          tool_calls: message.tool_calls,
        });
        for (const call of message.tool_calls) {
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(call.function.arguments || '{}') as Record<string, unknown>;
          } catch {
            args = {};
          }
          const result = runTool(call.function.name, args, params, trace, collected);
          messages.push({
            role: 'tool',
            tool_call_id: call.id,
            content: JSON.stringify(result),
          });
        }
        continue;
      }

      return {
        text: message.content ?? 'Não consegui formular a resposta agora.',
        toolCalls: trace,
        lots: collected.slice(0, 5),
        source: 'openai',
      };
    }
    throw new Error('AI tool loop excedido');
  } catch {
    const fallback = localAnswer(params);
    return {
      ...fallback,
      text: `${fallback.text}\n\n(IA remota indisponível agora — respondi com o motor local seguro, sem inventar dados.)`,
    };
  }
}

function systemPrompt(location: LocationFilter): string {
  return [
    'Você é o Assistente Arroboi IA, especialista em mercado de gado Brasil e Paraguai.',
    'Regras:',
    `- Localização ativa do usuário: ${JSON.stringify(location)}. Respeite-a por padrão.`,
    '- Só altere país/estado/cidade quando o usuário pedir explicitamente (ex.: "novillos no Paraguai").',
    '- Use SEMPRE as ferramentas antes de citar lotes, fretes ou médias. Nunca invente lotes, preços, distâncias ou números.',
    '- Cite preço na moeda original do lote (BRL/USD/PYG) e informe distância em km quando disponível.',
    '- O Arroboi não intermedeia pagamento, documentação sanitária (GTA/laudos no BR, guias/SENACSA no PY) nem frete: tudo é fechado entre as partes ou com a leiloeira oficial.',
    '- Responda em português do Brasil, curto e objetivo, no máximo 6 linhas, usando bullets quando listar lotes.',
  ].join('\n');
}


