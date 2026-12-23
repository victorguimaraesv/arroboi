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

/** Considera "preenchido" apenas texto com conteúdo real. */
const filled = (value?: string | null): boolean => Boolean(value && value.trim());

const pickText = (remote?: string, local?: string): string | undefined =>
  filled(remote) ? remote : local;

/**
 * Combina o perfil local com o registro do Supabase sem apagar o que o usuário
 * já tem no aparelho.
 *
 * O `hydrate` antigo fazia `me = remoteMe`: quando a linha remota vinha vazia
 * (perfil criado antes do primeiro save, RLS ou upsert que falhou), nome,
 * fazenda, foto e capa "sumiam" depois do primeiro render — origem do
 * pisca-pisca relatado no celular. Aqui o remoto vence só quando tem conteúdo;
 * arrays e atuações nunca encolhem por causa de um registro incompleto.
 */
export function mergeProfiles(local: Profile, remote: Profile): Profile {
  const merged: Profile = { ...local, ...remote };

  merged.name = pickText(remote.name, local.name) ?? '';
  merged.farm_name = pickText(remote.farm_name, local.farm_name);
  merged.bio = pickText(remote.bio, local.bio);
  merged.handle = pickText(remote.handle, local.handle);
  merged.email = pickText(remote.email, local.email);
  merged.instagram = pickText(remote.instagram, local.instagram);
  merged.avatar_url = pickText(remote.avatar_url, local.avatar_url);
  merged.cover_url = pickText(remote.cover_url, local.cover_url);
  merged.whatsapp = pickText(remote.whatsapp, local.whatsapp);
  merged.city = pickText(remote.city, local.city) ?? '';
  merged.state = pickText(remote.state, local.state) ?? '';

  // Tipo/praça/atuação: mantém o remoto quando existir, senão o local.
  merged.type = remote.type ?? local.type;
  merged.country_code = remote.country_code ?? local.country_code;
  merged.specialty = remote.specialty ?? local.specialty;
  merged.professions = remote.professions?.length ? remote.professions : local.professions;

  // Galerias e links: fica a maior lista (registro vazio não apaga fotos).
  merged.photos =
    (remote.photos?.length ?? 0) >= (local.photos?.length ?? 0)
      ? (remote.photos ?? local.photos)
      : local.photos;
  merged.links =
    (remote.links?.length ?? 0) >= (local.links?.length ?? 0)
      ? (remote.links ?? local.links)
      : local.links;
  // Raças em destaque: mesma regra das galerias — registro vazio não apaga.
  merged.breeds =
    (remote.breeds?.length ?? 0) >= (local.breeds?.length ?? 0)
      ? (remote.breeds ?? local.breeds)
      : local.breeds;

  return merged;
}

/** O remoto perdeu algo que o local (já mesclado) tem? Vale reenviar uma vez. */
export function profileNeedsSync(remote: Profile, merged: Profile): boolean {
  return (
    (!filled(remote.name) && filled(merged.name)) ||
    (!filled(remote.handle) && filled(merged.handle)) ||
    (!filled(remote.avatar_url) && filled(merged.avatar_url)) ||
    (!filled(remote.cover_url) && filled(merged.cover_url)) ||
    (!filled(remote.whatsapp) && filled(merged.whatsapp)) ||
    // Raças em destaque só existem no banco depois da migration 20261224:
    // perfil remoto sem raças é reenviado uma vez (o upsert tem fallback).
    (!(remote.breeds?.length ?? 0) && (merged.breeds?.length ?? 0) > 0)
  );
}

/** Perfil tem identidade suficiente para virar linha no Supabase? */
export function hasIdentity(profile: Profile): boolean {
  return [profile.name, profile.farm_name, profile.handle, profile.email].some(filled);
}

