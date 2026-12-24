import type { Profile, ProfileSuggestion } from '../types';
import { shortRuralTag } from '../data/ruralProfile';

/**
 * Sugestões de conexão ("amigos"): ranqueia perfis que o usuário ainda não
 * conectou por
 *   • tags em comum — `cattle_breeds` (3 pts), `management_types` (2 pts) e
 *     `production_cycles` (2 pts);
 *   • sinergia na cadeia — ex.: Cria <-> Recria e Engorda (3 pts por fase
 *     complementar do outro, isto é, que não é igual às minhas);
 *   • mesma praça/país — estado (2), país (1), cidade (1).
 *
 * A mesma pontuação está na RPC `suggest_profiles` (migration 20261227): o app
 * usa esta versão como runqueamento local (offline / migration pendente) e
 * como fallback quando a RPC não responde.
 */

/** Pares com sinergia de cadeia: quem cria casa com quem recria/engorda. */
export const SYNERGY_PAIRS: [string, string][] = [
  ['Cria', 'Recria'],
  ['Cria', 'Recria e Engorda'],
  ['Cria', 'Engorda/Terminação'],
  ['Recria', 'Recria e Engorda'],
  ['Recria', 'Engorda/Terminação'],
  ['Recria e Engorda', 'Engorda/Terminação'],
  ['Ciclo Completo (Cria, Recria e Engorda)', 'Cria'],
  ['Ciclo Completo (Cria, Recria e Engorda)', 'Recria'],
  ['Ciclo Completo (Cria, Recria e Engorda)', 'Recria e Engorda'],
  ['Ciclo Completo (Cria, Recria e Engorda)', 'Engorda/Terminação'],
];

const lower = (values?: readonly string[] | null): string[] =>
  (values ?? []).map((value) => value.trim().toLowerCase()).filter(Boolean);

/** Valores em comum (texto original de `candidate`, na ordem dele). */
export function sharedTags(
  mine?: readonly string[] | null,
  theirs?: readonly string[] | null,
): string[] {
  const set = new Set(lower(mine));
  const seen = new Set<string>();
  return (theirs ?? []).filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || !set.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Fases do outro que NÃO são iguais às minhas e fecham par de sinergia. */
export function synergyPartners(
  mine?: readonly string[] | null,
  theirs?: readonly string[] | null,
): string[] {
  const myCycles = new Set(lower(mine));
  const seen = new Set<string>();
  const partners: string[] = [];
  for (const value of theirs ?? []) {
    const key = value.trim().toLowerCase();
    // Fase igual já pontua como tag em comum (não conta duas vezes).
    if (!key || seen.has(key) || myCycles.has(key)) continue;
    const pair = SYNERGY_PAIRS.find(
      ([a, b]) =>
        (b.toLowerCase() === key && myCycles.has(a.toLowerCase())) ||
        (a.toLowerCase() === key && myCycles.has(b.toLowerCase())),
    );
    if (!pair) continue;
    seen.add(key);
    partners.push(value);
  }
  return partners;
}

export interface SuggestionScore {
  score: number;
  shared: string[];
}

/** Pontuação de um candidato em relação ao meu perfil (espelha a RPC). */
export function scoreSuggestion(me: Profile, candidate: Profile): SuggestionScore {
  const breeds = sharedTags(me.cattle_breeds, candidate.cattle_breeds);
  const management = sharedTags(me.management_types, candidate.management_types);
  const cycles = sharedTags(me.production_cycles, candidate.production_cycles);
  const partners = synergyPartners(me.production_cycles, candidate.production_cycles);

  let score = breeds.length * 3 + management.length * 2 + cycles.length * 2 + partners.length * 3;
  if (candidate.state?.trim() && candidate.state === me.state) score += 2;
  if (candidate.country_code === me.country_code) score += 1;
  if (candidate.city?.trim() && candidate.city === me.city) score += 1;

  return { score, shared: [...breeds, ...management, ...cycles] };
}

/**
 * Selo curto do motivo da sugestão, ex.: "Nelore · RIP · MS"
 * (até 2 tags: raça → manejo → ciclo/sinergia, e a praça no fim).
 */
export function suggestionReason(me: Profile, candidate: Profile): string {
  const parts: string[] = [];
  const breeds = sharedTags(me.cattle_breeds, candidate.cattle_breeds);
  if (breeds[0]) parts.push(shortRuralTag(breeds[0]));

  const management = sharedTags(me.management_types, candidate.management_types);
  if (management[0]) {
    parts.push(shortRuralTag(management[0]));
  } else {
    const cycles = sharedTags(me.production_cycles, candidate.production_cycles);
    if (cycles[0]) parts.push(shortRuralTag(cycles[0]));
    else {
      const partner = synergyPartners(me.production_cycles, candidate.production_cycles)[0];
      if (partner) parts.push(shortRuralTag(partner));
    }
  }

  const place = candidate.state?.trim() || candidate.country_code;
  if (place && !parts.includes(place)) parts.push(place);
  return parts.slice(0, 3).join(' · ');
}

/** Meu perfil já tem tags suficientes para gerar sugestões? */
export function hasSuggestionTags(profile: Profile): boolean {
  return Boolean(
    profile.cattle_breeds?.length ||
      profile.management_types?.length ||
      profile.production_cycles?.length,
  );
}

/**
 * Ranqueia as sugestões locais: exclui o próprio perfil, quem já está conectado
 * e perfis sem @handle (não dá para conectar). Só devolve quem pontuou > 0.
 */
export function rankSuggestions(
  me: Profile,
  profiles: Profile[],
  connectedIds: readonly string[] = [],
  limit = 8,
): ProfileSuggestion[] {
  const connected = new Set(connectedIds);
  return profiles
    .filter(
      (profile) =>
        profile.id !== me.id &&
        !connected.has(profile.id) &&
        Boolean(profile.handle?.trim()),
    )
    .map((profile) => {
      const { score, shared } = scoreSuggestion(me, profile);
      return { profile, score, shared, reason: suggestionReason(me, profile) };
    })
    .filter((suggestion) => suggestion.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.profile.name || '').localeCompare(b.profile.name || '', 'pt-BR'),
    )
    .slice(0, Math.max(1, limit));
}
