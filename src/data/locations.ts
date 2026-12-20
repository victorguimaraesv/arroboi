import type { CountryCode } from '../types';
import { normalizeText } from '../lib/format';

export type LocationKind =
  | 'polo'
  | 'leilao'
  | 'feira'
  | 'frigorifico'
  | 'venda_direta'
  | 'confinamento';

export interface MarketLocation {
  id: string;
  name: string;
  state: string;
  country: CountryCode;
  lat: number;
  lng: number;
  kind: LocationKind;
  note?: string;
}

export const LOCATION_KIND_LABEL: Record<LocationKind, string> = {
  polo: 'Polo pecuário',
  leilao: 'Leilão',
  feira: 'Feira',
  frigorifico: 'Frigorífico',
  venda_direta: 'Venda direta',
  confinamento: 'Confinamento',
};

export const BR_STATES: { code: string; name: string }[] = [
  { code: 'AC', name: 'Acre' },
  { code: 'AL', name: 'Alagoas' },
  { code: 'AP', name: 'Amapá' },
  { code: 'AM', name: 'Amazonas' },
  { code: 'BA', name: 'Bahia' },
  { code: 'CE', name: 'Ceará' },
  { code: 'DF', name: 'Distrito Federal' },
  { code: 'ES', name: 'Espírito Santo' },
  { code: 'GO', name: 'Goiás' },
  { code: 'MA', name: 'Maranhão' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'PA', name: 'Pará' },
  { code: 'PB', name: 'Paraíba' },
  { code: 'PR', name: 'Paraná' },
  { code: 'PE', name: 'Pernambuco' },
  { code: 'PI', name: 'Piauí' },
  { code: 'RJ', name: 'Rio de Janeiro' },
  { code: 'RN', name: 'Rio Grande do Norte' },
  { code: 'RS', name: 'Rio Grande do Sul' },
  { code: 'RO', name: 'Rondônia' },
  { code: 'RR', name: 'Roraima' },
  { code: 'SC', name: 'Santa Catarina' },
  { code: 'SP', name: 'São Paulo' },
  { code: 'SE', name: 'Sergipe' },
  { code: 'TO', name: 'Tocantins' },
];

export const PY_DEPARTMENTS: { code: string; name: string }[] = [
  { code: 'Alto Paraguay', name: 'Alto Paraguay' },
  { code: 'Alto Paraná', name: 'Alto Paraná' },
  { code: 'Amambay', name: 'Amambay' },
  { code: 'Boquerón', name: 'Boquerón' },
  { code: 'Caaguazú', name: 'Caaguazú' },
  { code: 'Caazapá', name: 'Caazapá' },
  { code: 'Canindeyú', name: 'Canindeyú' },
  { code: 'Central', name: 'Central' },
  { code: 'Concepción', name: 'Concepción' },
  { code: 'Cordillera', name: 'Cordillera' },
  { code: 'Guairá', name: 'Guairá' },
  { code: 'Itapúa', name: 'Itapúa' },
  { code: 'Misiones', name: 'Misiones' },
  { code: 'Ñeembucú', name: 'Ñeembucú' },
  { code: 'Paraguarí', name: 'Paraguarí' },
  { code: 'Presidente Hayes', name: 'Presidente Hayes' },
  { code: 'San Pedro', name: 'San Pedro' },
];

/** Centros aproximados para municípios do IBGE sem coordenada curada. */
export const STATE_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  AC: { lat: -9.9747, lng: -67.8076 },
  AL: { lat: -9.6658, lng: -35.7353 },
  AP: { lat: 0.0349, lng: -51.0694 },
  AM: { lat: -3.119, lng: -60.0217 },
  BA: { lat: -12.9714, lng: -38.5014 },
  CE: { lat: -3.7172, lng: -38.5433 },
  DF: { lat: -15.7939, lng: -47.8828 },
  ES: { lat: -20.3155, lng: -40.3128 },
  GO: { lat: -16.6869, lng: -49.2648 },
  MA: { lat: -2.5307, lng: -44.3068 },
  MT: { lat: -15.6014, lng: -56.0979 },
  MS: { lat: -20.4697, lng: -54.6201 },
  MG: { lat: -19.9167, lng: -43.9345 },
  PA: { lat: -1.4558, lng: -48.4902 },
  PB: { lat: -7.1195, lng: -34.845 },
  PR: { lat: -25.4284, lng: -49.2733 },
  PE: { lat: -8.0476, lng: -34.877 },
  PI: { lat: -5.0892, lng: -42.8016 },
  RJ: { lat: -22.9068, lng: -43.1729 },
  RN: { lat: -5.7945, lng: -35.211 },
  RS: { lat: -30.0346, lng: -51.2177 },
  RO: { lat: -8.7608, lng: -63.8999 },
  RR: { lat: 2.8235, lng: -60.6758 },
  SC: { lat: -27.5949, lng: -48.5482 },
  SP: { lat: -23.5505, lng: -46.6333 },
  SE: { lat: -10.9472, lng: -37.0731 },
  TO: { lat: -10.1689, lng: -48.3317 },
};

type Row = [name: string, state: string, lat: number, lng: number, kind?: LocationKind, note?: string];

const make = (country: CountryCode, rows: Row[]): MarketLocation[] =>
  rows.map(([name, state, lat, lng, kind = 'polo', note]) => ({
    id: `${country}-${state}-${normalizeText(name).replace(/[^a-z0-9]+/g, '-')}`,
    name,
    state,
    country,
    lat,
    lng,
    kind,
    note,
  }));

const BR_ROWS: Row[] = [
  // MS
  ['Campo Grande', 'MS', -20.4697, -54.6201, 'polo', 'Capital e entrono de leilões'],
  ['Dourados', 'MS', -22.2211, -54.8056, 'leilao', 'Polo de grãos e pecuária'],
  ['Três Lagoas', 'MS', -20.7511, -51.6783, 'polo', 'Leste de MS'],
  ['Corumbá', 'MS', -19.0078, -57.6513, 'frigorifico', 'Pantanal e fronteira'],
  ['Aquidauana', 'MS', -20.4711, -55.7872, 'feira', 'Feiras e recria no Pantanal'],
  ['Naviraí', 'MS', -23.0619, -54.1994, 'venda_direta', 'Conesul de MS'],
  ['Ribas do Rio Pardo', 'MS', -20.4447, -53.7639, 'leilao', 'Vale do Paraná'],
  ['Terenos', 'MS', -20.4422, -54.8606, 'leilao', 'Entorno de Campo Grande'],
  ['Ponta Porã', 'MS', -22.5361, -55.7256, 'leilao', 'Fronteira com Pedro Juan Caballero'],
  ['Maracaju', 'MS', -21.6144, -55.1678, 'polo', 'Pecuária e agricultura'],
  ['Sidrolândia', 'MS', -20.9319, -54.9613, 'polo', 'Entorno da capital'],
  ['Coxim', 'MS', -18.5067, -54.76, 'polo', 'Norte de MS'],
  ['Chapadão do Sul', 'MS', -18.7944, -52.6236, 'polo', 'Cerrado de MS'],
  ['Nova Andradina', 'MS', -22.2333, -53.3436, 'polo', 'Leste de MS'],
  ['Paranaíba', 'MS', -19.6772, -51.1908, 'polo', 'Alto Paraná de MS'],

  // MT
  ['Cuiabá', 'MT', -15.6014, -56.0979, 'polo', 'Capital e maior polo do estado'],
  ['Cáceres', 'MT', -16.0764, -57.6819, 'leilao', 'Pantanal Norte'],
  ['Rondonópolis', 'MT', -16.4708, -54.6356, 'polo', 'Sul de MT'],
  ['Sinop', 'MT', -11.8604, -55.5091, 'polo', 'Norte de MT'],
  ['Água Boa', 'MT', -14.0511, -52.1606, 'polo', 'Vale do Araguaia'],
  ['Barra do Garças', 'MT', -15.89, -52.2567, 'polo', 'Leste de MT'],
  ['Lucas do Rio Verde', 'MT', -13.0583, -55.9194, 'polo', 'Médio-norte'],
  ['Sorriso', 'MT', -12.5425, -55.7211, 'polo', 'Médio-norte'],
  ['Tangará da Serra', 'MT', -14.6229, -57.4933, 'polo', 'Sudoeste de MT'],
  ['Pontes e Lacerda', 'MT', -15.2261, -59.335, 'polo', 'Oeste de MT'],

  // GO
  ['Goiânia', 'GO', -16.6869, -49.2648, 'polo', 'Capital e entrono'],
  ['Rio Verde', 'GO', -17.7923, -50.9192, 'polo', 'Sudoeste Goiano'],
  ['Jataí', 'GO', -17.8814, -51.7144, 'polo', 'Sudoeste Goiano'],
  ['Mineiros', 'GO', -17.5694, -52.5511, 'polo', 'Sudoeste Goiano'],
  ['Itumbiara', 'GO', -18.4192, -49.2153, 'polo', 'Sul de GO'],
  ['Anápolis', 'GO', -16.3281, -48.9534, 'polo', 'Centro Goiano'],
  ['Catalão', 'GO', -18.1658, -47.9464, 'polo', 'Sudeste Goiano'],

  // MG
  ['Uberaba', 'MG', -19.7472, -47.9381, 'leilao', 'Capital do zebu e leilões PO'],
  ['Uberlândia', 'MG', -18.9186, -48.2772, 'polo', 'Triângulo Mineiro'],
  ['Montes Claros', 'MG', -16.7286, -43.8578, 'polo', 'Norte de Minas'],
  ['Belo Horizonte', 'MG', -19.9167, -43.9345, 'polo', 'Capital'],
  ['Patos de Minas', 'MG', -18.5789, -46.5181, 'polo', 'Alto Paranaíba'],
  ['Governador Valadares', 'MG', -18.8511, -41.9494, 'polo', 'Vale do Rio Doce'],
  ['Juiz de Fora', 'MG', -21.7642, -43.3503, 'polo', 'Zona da Mata'],

  // SP
  ['Araçatuba', 'SP', -21.2089, -50.4328, 'polo', 'Noroeste paulista'],
  ['Barretos', 'SP', -20.5572, -48.5678, 'feira', 'Feira e leilões de gado'],
  ['São José do Rio Preto', 'SP', -20.8113, -49.3758, 'polo', 'Noroeste paulista'],
  ['Presidente Prudente', 'SP', -22.1256, -51.3889, 'polo', 'Oeste paulista'],
  ['Bauru', 'SP', -22.3145, -49.0606, 'polo', 'Centro-oeste paulista'],
  ['Ribeirão Preto', 'SP', -21.1775, -47.8103, 'polo', 'Nordeste paulista'],
  ['Campinas', 'SP', -22.9099, -47.0626, 'polo', 'Região metropolitana'],
  ['São Paulo', 'SP', -23.5505, -46.6333, 'polo', 'Capital'],

  // PR
  ['Maringá', 'PR', -23.4205, -51.9331, 'polo', 'Norte do Paraná'],
  ['Londrina', 'PR', -23.3045, -51.1696, 'polo', 'Norte do Paraná'],
  ['Cascavel', 'PR', -24.9555, -53.4552, 'polo', 'Oeste do Paraná'],
  ['Curitiba', 'PR', -25.4284, -49.2733, 'polo', 'Capital'],
  ['Ponta Grossa', 'PR', -25.0916, -50.1668, 'polo', 'Campos Gerais'],
  ['Umuarama', 'PR', -23.7664, -53.3203, 'polo', 'Noroeste do Paraná'],


  // PA
  ['Redenção', 'PA', -8.0286, -50.0311, 'polo', 'Sul do Pará'],
  ['Marabá', 'PA', -5.3686, -49.1178, 'polo', 'Sudeste do Pará'],
  ['Paragominas', 'PA', -2.9956, -47.3528, 'polo', 'Nordeste do Pará'],
  ['Santarém', 'PA', -2.4431, -54.7083, 'polo', 'Oeste do Pará'],
  ['Belém', 'PA', -1.4558, -48.4902, 'polo', 'Capital'],

  // TO
  ['Palmas', 'TO', -10.1689, -48.3317, 'polo', 'Capital'],
  ['Araguaína', 'TO', -7.1911, -48.2072, 'polo', 'Norte de TO'],
  ['Gurupi', 'TO', -11.7292, -49.0686, 'polo', 'Sul de TO'],
  ['Colinas do Tocantins', 'TO', -8.0578, -48.4753, 'polo', 'Centro-norte'],

  // RO / AC
  ['Porto Velho', 'RO', -8.7608, -63.8999, 'polo', 'Capital'],
  ['Ji-Paraná', 'RO', -10.8853, -61.9517, 'polo', 'Centro de RO'],
  ['Vilhena', 'RO', -12.7406, -60.1458, 'polo', 'Sudeste de RO'],
  ['Ariquemes', 'RO', -9.9133, -63.0408, 'polo', 'Vale do Jamari'],
  ['Rio Branco', 'AC', -9.9747, -67.8076, 'polo', 'Capital'],
  ['Cruzeiro do Sul', 'AC', -7.6278, -72.6756, 'polo', 'Juruá'],
  ['Sena Madureira', 'AC', -9.0656, -68.6572, 'polo', 'Vale do Acre'],

  // BA
  ['Salvador', 'BA', -12.9714, -38.5014, 'polo', 'Capital'],
  ['Feira de Santana', 'BA', -12.2664, -38.9663, 'feira', 'Maior feira do interior'],
  ['Barreiras', 'BA', -12.1528, -44.9903, 'polo', 'Oeste da Bahia'],
  ['Vitória da Conquista', 'BA', -14.8619, -40.8442, 'polo', 'Sudoeste baiano'],
  ['Luís Eduardo Magalhães', 'BA', -12.0969, -45.7989, 'polo', 'Oeste da Bahia'],
  ['Juazeiro', 'BA', -9.4117, -40.4986, 'polo', 'Vale do São Francisco'],

  // RS / SC / ES / RJ / DF
  ['Porto Alegre', 'RS', -30.0346, -51.2177, 'polo', 'Capital'],
  ['Bagé', 'RS', -31.3311, -54.1069, 'polo', 'Campanha gaúcha'],
  ['Pelotas', 'RS', -31.7654, -52.3376, 'polo', 'Sul do RS'],
  ['Santa Maria', 'RS', -29.6842, -53.8069, 'polo', 'Centro do RS'],
  ['Passo Fundo', 'RS', -28.2628, -52.4091, 'polo', 'Norte do RS'],
  ['Uruguaiana', 'RS', -29.7547, -57.0883, 'polo', 'Fronteira oeste'],
  ['Florianópolis', 'SC', -27.5949, -48.5482, 'polo', 'Capital'],
  ['Chapecó', 'SC', -27.0964, -52.6183, 'polo', 'Oeste catarinense'],
  ['Concórdia', 'SC', -27.2342, -52.0278, 'frigorifico', 'Oeste catarinense'],
  ['Lages', 'SC', -27.8161, -50.3261, 'polo', 'Serra catarinense'],
  ['Vitória', 'ES', -20.3155, -40.3128, 'polo', 'Capital'],
  ['Colatina', 'ES', -19.5394, -40.6306, 'polo', 'Noroeste do ES'],
  ['Linhares', 'ES', -19.3936, -40.0656, 'polo', 'Norte do ES'],
  ['Rio de Janeiro', 'RJ', -22.9068, -43.1729, 'polo', 'Capital'],
  ['Campos dos Goytacazes', 'RJ', -21.7545, -41.3244, 'polo', 'Norte fluminense'],
  ['Brasília', 'DF', -15.7939, -47.8828, 'polo', 'Capital federal'],

  // MA / PI
  ['São Luís', 'MA', -2.5307, -44.3068, 'polo', 'Capital'],
  ['Imperatriz', 'MA', -5.5264, -47.4917, 'polo', 'Sul do MA'],
  ['Balsas', 'MA', -7.5325, -46.0356, 'polo', 'Sul do MA'],
  ['Teresina', 'PI', -5.0892, -42.8016, 'polo', 'Capital'],
  ['Parnaíba', 'PI', -2.9044, -41.7767, 'polo', 'Litoral do PI'],

  // AP / AM / RR
  ['Macapá', 'AP', 0.0349, -51.0694, 'polo', 'Capital'],
  ['Manaus', 'AM', -3.119, -60.0217, 'polo', 'Capital'],
  ['Parintins', 'AM', -2.6283, -56.7358, 'polo', 'Baixo Amazonas'],
  ['Boa Vista', 'RR', 2.8235, -60.6758, 'polo', 'Capital'],

  // PB / PE / AL / SE / RN / CE
  ['João Pessoa', 'PB', -7.1195, -34.845, 'polo', 'Capital'],
  ['Campina Grande', 'PB', -7.2306, -35.8811, 'feira', 'Agreste paraibano'],
  ['Recife', 'PE', -8.0476, -34.877, 'polo', 'Capital'],
  ['Caruaru', 'PE', -8.2828, -35.9722, 'feira', 'Agreste pernambucano'],
  ['Petrolina', 'PE', -9.3891, -40.503, 'polo', 'Vale do São Francisco'],
  ['Maceió', 'AL', -9.6658, -35.7353, 'polo', 'Capital'],
  ['Arapiraca', 'AL', -9.7525, -36.6611, 'polo', 'Agreste alagoano'],
  ['Aracaju', 'SE', -10.9472, -37.0731, 'polo', 'Capital'],
  ['Nossa Senhora da Glória', 'SE', -10.2183, -37.4203, 'polo', 'Sertão sergipano'],
  ['Natal', 'RN', -5.7945, -35.211, 'polo', 'Capital'],
  ['Mossoró', 'RN', -5.1875, -37.3442, 'polo', 'Oeste potiguar'],
  ['Fortaleza', 'CE', -3.7172, -38.5433, 'polo', 'Capital'],
  ['Sobral', 'CE', -3.6861, -40.3497, 'polo', 'Noroeste cearense'],
  ['Juazeiro do Norte', 'CE', -7.2131, -39.3153, 'polo', 'Cariri'],
];


const PY_ROWS: Row[] = [
  ['Pedro Juan Caballero', 'Amambay', -22.5472, -55.7333, 'leilao', 'Fronteira com Ponta Porã'],
  ['Concepción', 'Concepción', -23.4097, -57.4344, 'leilao', 'Norte do Paraguai'],
  ['Ciudad del Este', 'Alto Paraná', -25.5097, -54.6111, 'polo', 'Tríplice Fronteira'],
  ['Hernandarias', 'Alto Paraná', -25.4083, -54.6333, 'polo', 'Região de Itaipu'],
  ['Salto del Guairá', 'Canindeyú', -24.0625, -54.3069, 'leilao', 'Fronteira com MS'],
  ['Asunción', 'Central', -25.2637, -57.5759, 'polo', 'Capital'],
  ['Mariano Roque Alonso', 'Central', -25.2117, -57.5333, 'feira', 'Feira e remates'],
  ['Villa Hayes', 'Presidente Hayes', -25.1, -57.5333, 'polo', 'Chaco e porto'],
  ['Pozo Colorado', 'Presidente Hayes', -23.4919, -58.7928, 'polo', 'Chaco paraguaio'],
  ['Filadelfia', 'Boquerón', -22.35, -60.0333, 'feira', 'Chaco Central'],
  ['Loma Plata', 'Boquerón', -22.3833, -59.8333, 'polo', 'Cooperativa Chortitzer'],
  ['Mariscal Estigarribia', 'Boquerón', -22.0333, -60.6167, 'polo', 'Alto Chaco'],
  ['Santa Rosa del Aguaray', 'San Pedro', -23.8, -56.4667, 'polo', 'San Pedro'],
  ['San Pedro del Ycuamandyyú', 'San Pedro', -24.0833, -57.0833, 'polo', 'Capital de San Pedro'],
  ['Coronel Oviedo', 'Caaguazú', -25.45, -56.45, 'polo', 'Centro do Paraguai'],
  ['Villarrica', 'Guairá', -25.75, -56.45, 'polo', 'Guairá'],
  ['Encarnación', 'Itapúa', -27.3306, -55.8667, 'polo', 'Sul do Paraguai'],
  ['Pilar', 'Ñeembucú', -26.8667, -58.3, 'polo', 'Ñeembucú'],
  ['Caaguazú', 'Caaguazú', -25.4667, -56.0167, 'polo', 'Caaguazú'],
  ['Paraguarí', 'Paraguarí', -25.6333, -57.15, 'polo', 'Paraguarí'],
  ['Caacupé', 'Cordillera', -25.3833, -57.1333, 'polo', 'Cordillera'],
  ['Caazapá', 'Caazapá', -26.2, -56.3667, 'polo', 'Caazapá'],
  ['Fuerte Olimpo', 'Alto Paraguay', -21.0333, -57.8667, 'polo', 'Alto Paraguay'],
  ['Curuguaty', 'Canindeyú', -24.4833, -55.7, 'polo', 'Canindeyú'],
  ['San Juan Bautista', 'Misiones', -26.6667, -57.15, 'polo', 'Misiones'],
  ['Neuland', 'Boquerón', -22.65, -60.1333, 'polo', 'Colônia menonita'],
];

export const PLACES: MarketLocation[] = [...make('BR', BR_ROWS), ...make('PY', PY_ROWS)];

export type PlacePreset = MarketLocation;

export function placesFor(country: 'ALL' | CountryCode): MarketLocation[] {
  if (country === 'ALL') return PLACES;
  return PLACES.filter((place) => place.country === country);
}

export function statesFor(country: 'ALL' | CountryCode): { code: string; name: string }[] {
  if (country === 'BR') return BR_STATES;
  if (country === 'PY') return PY_DEPARTMENTS;
  return [
    ...BR_STATES.map((state) => ({ code: state.code, name: `${state.name} (BR)` })),
    ...PY_DEPARTMENTS.map((department) => ({
      code: department.code,
      name: `${department.name} (PY)`,
    })),
  ];
}


export function findPlace(
  city: string,
  state: string | null,
  country: 'ALL' | CountryCode,
): MarketLocation | undefined {
  const target = normalizeText(city.trim());
  if (!target) return undefined;
  return PLACES.find(
    (place) =>
      normalizeText(place.name) === target &&
      (!state || place.state === state) &&
      (country === 'ALL' || place.country === country),
  );
}

export function stateCentroid(state: string): { lat: number; lng: number } {
  return STATE_CENTROIDS[state] ?? STATE_CENTROIDS.MS;
}

export function searchMarketLocations(
  query: string,
  country: 'ALL' | CountryCode,
  limit = 40,
): MarketLocation[] {
  const q = normalizeText(query.trim());
  const pool = placesFor(country);
  if (!q) return pool.slice(0, limit);
  const stateName = (code: string) =>
    [...BR_STATES, ...PY_DEPARTMENTS].find((item) => item.code === code)?.name ?? code;

  return pool
    .map((place) => {
      const name = normalizeText(place.name);
      const state = normalizeText(`${place.state} ${stateName(place.state)}`);
      const note = normalizeText(place.note ?? '');
      let score = 99;
      if (name.startsWith(q)) score = 0;
      else if (name.includes(q)) score = 1;
      else if (state.includes(q)) score = 2;
      else if (note.includes(q)) score = 3;
      return { place, score };
    })
    .filter((item) => item.score < 99)
    .sort((a, b) => a.score - b.score || a.place.name.localeCompare(b.place.name, 'pt-BR'))
    .slice(0, limit)
    .map((item) => item.place);
}

export interface IbgeMunicipality {
  name: string;
  state: string;
}

interface IbgeCache {
  at: number;
  items: IbgeMunicipality[];
}

const IBGE_CACHE_PREFIX = 'arroboi.ibge.v1.';
const IBGE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function readIbgeCache(uf: string): IbgeMunicipality[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${IBGE_CACHE_PREFIX}${uf}`);
    if (!raw) return null;
    const cache = JSON.parse(raw) as IbgeCache;
    if (!cache?.at || !Array.isArray(cache.items)) return null;
    if (Date.now() - cache.at > IBGE_TTL_MS) return null;
    return cache.items;
  } catch {
    return null;
  }
}

export async function fetchIbgeMunicipalities(
  uf: string,
  timeoutMs = 9000,
): Promise<IbgeMunicipality[]> {
  const cached = readIbgeCache(uf);
  if (cached?.length) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(
        uf,
      )}/municipios?orderBy=nome`,
      { signal: controller.signal },
    );
    if (!response.ok) throw new Error(`IBGE HTTP ${response.status}`);
    const json = (await response.json()) as { nome?: string }[];
    const items = json
      .map((item) => item.nome?.trim())
      .filter((name): name is string => Boolean(name))
      .map((name) => ({ name, state: uf }));
    if (typeof window !== 'undefined' && items.length) {
      try {
        window.localStorage.setItem(
          `${IBGE_CACHE_PREFIX}${uf}`,
          JSON.stringify({ at: Date.now(), items } satisfies IbgeCache),
        );
      } catch {
        /* cache cheio: segue sem persistir */
      }
    }
    return items;
  } finally {
    clearTimeout(timer);
  }
}

export function searchIbgeCache(uf: string, query: string, limit = 30): IbgeMunicipality[] {
  const items = readIbgeCache(uf) ?? [];
  const q = normalizeText(query.trim());
  if (!q) return items.slice(0, limit);
  return items
    .filter((item) => normalizeText(item.name).includes(q))
    .sort((a, b) => {
      const aStarts = normalizeText(a.name).startsWith(q) ? 0 : 1;
      const bStarts = normalizeText(b.name).startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.name.localeCompare(b.name, 'pt-BR');
    })
    .slice(0, limit);
}

export function ibgeLocation(item: IbgeMunicipality): MarketLocation {
  const center = stateCentroid(item.state);
  return {
    id: `BR-${item.state}-ibge-${normalizeText(item.name).replace(/[^a-z0-9]+/g, '-')}`,
    name: item.name,
    state: item.state,
    country: 'BR',
    lat: center.lat,
    lng: center.lng,
    kind: 'venda_direta',
    note: 'Município IBGE — coordenada aproximada pela capital do estado',
  };
}

