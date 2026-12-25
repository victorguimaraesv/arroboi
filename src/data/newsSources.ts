import type { CountryCode, NewsTheme } from '../types';

/** Linha de crédito de todo resumo publicado no app. */
export const NEWS_CREDIT = 'Redação Arroboi';

/**
 * Portais acompanhados no feed de notícias da pecuária — Brasil e Paraguai.
 * `id` é o mesmo usado em `functions/_lib/news.js` (leitura ao vivo).
 */
export interface NewsSource {
  id: string;
  /** Selo curto exibido no card (ex.: `ABCZ`). */
  badge: string;
  /** Nome completo para a linha de fonte. */
  name: string;
  site_url: string;
  country: CountryCode;
}

export const NEWS_SOURCES: NewsSource[] = [
  {
    id: 'abcz',
    badge: 'ABCZ',
    name: 'Associação Brasileira de Criadores de Zebu (ABCZ)',
    site_url: 'https://www.abcz.org.br/noticias',
    country: 'BR',
  },
  {
    id: 'portaldbo',
    badge: 'Portal DBO',
    name: 'Portal DBO',
    site_url: 'https://portaldbo.com.br/',
    country: 'BR',
  },
  {
    id: 'globorural',
    badge: 'Globo Rural',
    name: 'Globo Rural',
    site_url: 'https://globorural.globo.com/pecuaria/boi/',
    country: 'BR',
  },
  {
    id: 'pdoagro',
    badge: 'Portal do Agronegócio',
    name: 'Portal do Agronegócio',
    site_url: 'https://www.portaldoagronegocio.com.br/pecuaria/bovinos-de-corte',
    country: 'BR',
  },
  {
    id: 'canalrural',
    badge: 'Canal Rural',
    name: 'Canal Rural',
    site_url: 'https://www.canalrural.com.br/pecuaria/',
    country: 'BR',
  },
  {
    id: 'abiec',
    badge: 'ABIEC',
    name: 'ABIEC — Associação Brasileira das Indústrias Exportadoras de Carnes',
    site_url: 'https://abiec.com.br/noticias/',
    country: 'BR',
  },
  {
    id: 'comprerural',
    badge: 'Compre Rural',
    name: 'Compre Rural',
    site_url: 'https://www.comprerural.com/',
    country: 'BR',
  },
  {
    id: 'iagro',
    badge: 'IAGRO',
    name: 'IAGRO — Agência Estadual de Defesa Sanitária Animal e Vegetal (MS)',
    site_url: 'https://www.iagro.ms.gov.br/',
    country: 'BR',
  },
  {
    id: 'valoragro',
    badge: 'Valor Agro',
    name: 'Valor Agro — Primeiro portal de notícias agropecuárias do Paraguai',
    site_url: 'https://www.valoragro.com.py/',
    country: 'PY',
  },
  {
    id: 'abccolor',
    badge: 'ABC Color Rural',
    name: 'ABC Color — ABC Rural (Paraguai)',
    site_url: 'https://www.abc.com.py/abc-rural/',
    country: 'PY',
  },
  {
    id: 'lanacionpy',
    badge: 'La Nación PY',
    name: 'La Nación (Paraguai) — Economia e campo',
    site_url: 'https://www.lanacion.com.py/',
    country: 'PY',
  },
  {
    id: 'arp',
    badge: 'ARP',
    name: 'ARP — Asociación Rural del Paraguay',
    site_url: 'https://www.arp.org.py/',
    country: 'PY',
  },
  {
    id: 'senacsa',
    badge: 'SENACSA',
    name: 'SENACSA — Servicio Nacional de Calidad y Salud Animal (Paraguai)',
    site_url: 'https://www.senacsa.gov.py/',
    country: 'PY',
  },
];

export const NEWS_SOURCE_BY_ID: Record<string, NewsSource> = Object.fromEntries(
  NEWS_SOURCES.map((source) => [source.id, source]),
);

export const NEWS_THEME_LABEL: Record<NewsTheme, string> = {
  mercado: 'Mercado',
  genetica: 'Genética',
  sanidade: 'Sanidade',
  leiloes: 'Leilões',
  pracas: 'Praças',
  clima: 'Clima',
  manejo: 'Manejo',
  leite: 'Leite',
  tecnologia: 'Tecnologia',
};
