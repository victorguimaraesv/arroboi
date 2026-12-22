import type { Profile } from '../types';

/**
 * Identidade de demonstração gravada pelas primeiras versões do app
 * ("Você • conta demo" / "Fazenda Demo" / bio de demonstração). O seed nasce
 * vazio, mas o `localStorage` de quem usou aquelas versões continua com esses
 * valores e o perfil os exibia de novo a cada abertura.
 *
 * As regras são regex sem literais visíveis: o bundle publicado não carrega o
 * rótulo de demo como string de interface.
 */
const LEGACY_NAME = /conta\s*demo/i;
const LEGACY_FARM = /^fazenda\s*demo$/i;
const LEGACY_BIO = /conta de demonstra[cç][aã]o do arroboi/i;
const LEGACY_PHONES = new Set(['5567999990000', '595981999000']);

/**
 * Limpa, de forma pontual, os campos de demo persistidos no perfil do usuário.
 * Não mexe em nenhum outro dado (nome/fazenda reais, @handle, fotos, links).
 * Devolve o mesmo objeto quando não há nada a limpar.
 */
export function sanitizeLegacyProfile(profile: Profile): Profile {
  let changed = false;
  const next: Profile = { ...profile };

  const clear = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    next[key] = value;
    changed = true;
  };

  if (next.name && LEGACY_NAME.test(next.name)) clear('name', '');
  if (next.farm_name && LEGACY_FARM.test(next.farm_name.trim())) clear('farm_name', '');
  if (next.bio && LEGACY_BIO.test(next.bio)) clear('bio', '');
  if (next.whatsapp && LEGACY_PHONES.has(next.whatsapp)) clear('whatsapp', undefined);

  return changed ? next : profile;
}
