import type { SupabaseClient } from '@supabase/supabase-js';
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
  const pickList = (remoteList?: string[], localList?: string[]): string[] | undefined =>
    (remoteList?.length ?? 0) >= (localList?.length ?? 0) ? (remoteList ?? localList) : localList;

  merged.photos = pickList(remote.photos, local.photos);
  merged.links = pickList(remote.links, local.links);
  // Raças em destaque e tags do Produtor Rural: mesma regra das galerias —
  // registro vazio não apaga o que já está no aparelho.
  merged.breeds = pickList(remote.breeds, local.breeds);
  merged.production_cycles = pickList(remote.production_cycles, local.production_cycles);
  merged.management_types = pickList(remote.management_types, local.management_types);
  merged.cattle_breeds = pickList(remote.cattle_breeds, local.cattle_breeds);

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
    // Raças em destaque só existem no banco depois da migration 20261224 e as
    // tags do Produtor Rural depois da 20261226: perfil remoto sem elas é
    // reenviado uma vez (o upsert tem fallback sem as colunas novas).
    (!(remote.breeds?.length ?? 0) && (merged.breeds?.length ?? 0) > 0) ||
    (!(remote.production_cycles?.length ?? 0) && (merged.production_cycles?.length ?? 0) > 0) ||
    (!(remote.management_types?.length ?? 0) && (merged.management_types?.length ?? 0) > 0) ||
    (!(remote.cattle_breeds?.length ?? 0) && (merged.cattle_breeds?.length ?? 0) > 0)
  );
}

/** Perfil tem identidade suficiente para virar linha no Supabase? */
export function hasIdentity(profile: Profile): boolean {
  return [profile.name, profile.farm_name, profile.handle, profile.email].some(filled);
}

/**
 * Colunas que dependem de migrations recentes (20261224/20261226). Se o banco
 * ainda não as tem, o upsert é reenviado sem elas para não perder
 * nome/foto/capa/@usuario no sync.
 */
export const OPTIONAL_PROFILE_COLUMNS = [
  'breeds',
  'production_cycles',
  'management_types',
  'cattle_breeds',
] as const;

export function stripOptionalProfileColumns(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...row };
  for (const column of OPTIONAL_PROFILE_COLUMNS) delete next[column];
  return next;
}

/**
 * Upsert do perfil com degradação segura: tenta gravar com as colunas novas e,
 * se o Postgres recusar (coluna inexistente), reenvia sem elas. Falha de rede
 * fica só no console — a UI já salvou no estado local.
 */
export async function upsertProfileRow(
  client: SupabaseClient,
  row: Record<string, unknown>,
): Promise<boolean> {
  const { error } = await client.from('profiles').upsert(row, { onConflict: 'id' });
  if (!error) return true;
  const { error: retryError } = await client
    .from('profiles')
    .upsert(stripOptionalProfileColumns(row), { onConflict: 'id' });
  if (retryError) {
    console.warn(`[arroboi][db] perfil não sincronizou: ${retryError.message}`);
    return false;
  }
  return true;
}

