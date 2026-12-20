import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/**
 * Cliente Supabase opcional.
 * - Com VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY: o app lê do Postgres e
 *   presencia sessões reais via Realtime.
 * - Sem essas variáveis: o app roda em modo demo, 100% local (localStorage).
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true },
        realtime: { params: { eventsPerSecond: 2 } },
      })
    : null;

export const isSupabaseConfigured = Boolean(supabase);

/** Sessão anônima opcional: só é usada para RLS de escrita quando habilitada no projeto. */
export async function ensureAnonSession(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user?.id) return data.session.user.id;
    const { data: created, error } = await supabase.auth.signInAnonymously();
    if (error) return null;
    return created.user?.id ?? null;
  } catch {
    return null;
  }
}

export function supabaseStatusLabel(): string {
  return isSupabaseConfigured ? 'Supabase conectado' : 'Modo demo (local)';
}
