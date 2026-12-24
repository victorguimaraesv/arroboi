import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/**
 * Cliente Supabase central do app.
 * - Com VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY: feed, alertas, favoritos,
 *   perfil e chat leem/escrevem no Postgres e usam Realtime.
 * - Sem as variáveis: o app continua funcionando em modo local, sem badge de demo
 *   e sem inventar números de produção.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true },
        realtime: { params: { eventsPerSecond: 2 } },
      })
    : null;

export const isSupabaseConfigured = Boolean(supabase);

export const LOT_MEDIA_BUCKET =
  (import.meta.env.VITE_SUPABASE_BUCKET as string | undefined)?.trim() || 'lot-media';

/** Bucket das fotos enviadas no chat direto (criado na migration 20261228). */
export const MESSAGE_MEDIA_BUCKET =
  (import.meta.env.VITE_SUPABASE_MESSAGE_BUCKET as string | undefined)?.trim() || 'message-media';

let cachedUid: string | null | undefined;

/**
 * Zera o cache de UID. Chamado no sign-out: sem isso o `runRemote` continuava
 * enxergando a sessão antiga e tentava escrever com um uid já deslogado.
 */
export function resetAuthCache(): void {
  cachedUid = undefined;
}

/** Sessão anônima opcional: usada para RLS de escrita quando habilitada no projeto. */
export async function ensureAnonSession(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user?.id) {
      cachedUid = data.session.user.id;
      return cachedUid;
    }
    const { data: created, error } = await supabase.auth.signInAnonymously();
    if (error) return null;
    cachedUid = created.user?.id ?? null;
    return cachedUid;
  } catch {
    return null;
  }
}

/** Como o app está identificado no Postgres (usado no diagnóstico do feed). */
export type AuthIdentityKind = 'sessao' | 'anonima' | 'nenhuma';

/**
 * UID + tipo de identidade. `anonima` = sessão criada por `signInAnonymously`
 * (RLS de escrita por usuário); se o projeto estiver com login anônimo
 * desabilitado, volta `nenhuma` — leitura pública continua funcionando, só a
 * escrita autenticada fica de fora.
 */
export async function authIdentity(): Promise<{ uid: string | null; kind: AuthIdentityKind }> {
  if (!supabase) return { uid: null, kind: 'nenhuma' };
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (user?.id) {
      cachedUid = user.id;
      return { uid: user.id, kind: user.is_anonymous ? 'anonima' : 'sessao' };
    }
  } catch {
    /* segue para sessão anônima */
  }
  const uid = await ensureAnonSession();
  return { uid, kind: uid ? 'anonima' : 'nenhuma' };
}

/** UID autenticado (inclusive anônimo do Supabase Auth) para writes com RLS. */
export async function authUid(): Promise<string | null> {
  if (!supabase) return null;
  if (cachedUid !== undefined) return cachedUid;
  const identity = await authIdentity();
  return identity.uid;
}

/**
 * Executa uma escrita remota somente quando há cliente + UID.
 * Falha não quebra a UI, mas agora aparece no console com a causa do Postgres
 * (ex.: 42501 "permission denied for table") em vez de sumir em silêncio.
 */
export async function runRemote<T>(
  run: (client: SupabaseClient, uid: string) => Promise<T>,
): Promise<T | null> {
  if (!supabase) return null;
  const uid = await authUid();
  if (!uid) {
    console.warn('[arroboi][db] escrita ignorada: sem sessão Supabase (login anônimo desabilitado?)');
    return null;
  }
  try {
    return await run(supabase, uid);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[arroboi][db] escrita falhou:', message);
    return null;
  }
}

export function supabaseStatusLabel(): string {
  return isSupabaseConfigured ? 'Ao vivo' : 'Local';
}
