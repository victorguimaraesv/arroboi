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

let cachedUid: string | null | undefined;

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

/** UID autenticado (inclusive anônimo do Supabase Auth) para writes com RLS. */
export async function authUid(): Promise<string | null> {
  if (!supabase) return null;
  if (cachedUid !== undefined) return cachedUid;
  try {
    const { data } = await supabase.auth.getSession();
    const id = data.session?.user?.id ?? null;
    if (id) {
      cachedUid = id;
      return id;
    }
  } catch {
    /* segue para sessão anônima */
  }
  return ensureAnonSession();
}

/** Executa uma escrita remota somente quando há cliente + UID; falha é silenciosa. */
export async function runRemote<T>(
  run: (client: SupabaseClient, uid: string) => Promise<T>,
): Promise<T | null> {
  if (!supabase) return null;
  const uid = await authUid();
  if (!uid) return null;
  try {
    return await run(supabase, uid);
  } catch {
    return null;
  }
}

export function supabaseStatusLabel(): string {
  return isSupabaseConfigured ? 'Ao vivo' : 'Local';
}
