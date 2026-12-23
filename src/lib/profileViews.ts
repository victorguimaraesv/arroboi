import type { Profile, ProfileView } from '../types';

/** Chave de sessão que marca "já contei esta visita nesta sessão do navegador". */
const SESSION_PREFIX = 'arroboi.viewed.';

function sessionKey(profileId: string): string {
  return `${SESSION_PREFIX}${profileId}`;
}

/** Já registrou esta visita nesta sessão? (sessionStorage indisponível → não). */
export function alreadyCountedThisSession(profileId: string): boolean {
  try {
    return window.sessionStorage.getItem(sessionKey(profileId)) !== null;
  } catch {
    return false;
  }
}

export function markCountedThisSession(profileId: string): void {
  try {
    window.sessionStorage.setItem(sessionKey(profileId), new Date().toISOString());
  } catch {
    /* modo privado/quota: a visita ainda é contada uma vez pelo servidor */
  }
}

/**
 * Decide se a visita deve gerar contagem:
 *  - só com sessão autenticada (anônimo nunca infla contador);
 *  - nunca no próprio perfil;
 *  - uma única vez por sessão do navegador (recarregar não soma de novo).
 */
export function shouldCountView(input: {
  viewerId: string | null;
  profileId: string;
}): boolean {
  const { viewerId, profileId } = input;
  if (!viewerId || !profileId) return false;
  if (viewerId === profileId) return false;
  return !alreadyCountedThisSession(profileId);
}

/** Linha de visita já com o perfil público de quem visitou. */
export interface ProfileViewEntry extends ProfileView {
  viewerName: string;
  viewerAvatar?: string;
  viewerHandle?: string;
  viewerCountry?: Profile['country_code'];
}

/** Junta as linhas de `profile_views` com o perfil público de quem visitou. */
export function decorateProfileViews(
  views: ProfileView[],
  profiles: Profile[],
): ProfileViewEntry[] {
  return [...views]
    .sort((a, b) => (Date.parse(b.last_viewed_at) || 0) - (Date.parse(a.last_viewed_at) || 0))
    .map((view) => {
      const viewer = profiles.find((profile) => profile.id === view.viewer_id);
      return {
        ...view,
        viewerName: viewer?.farm_name?.trim() || viewer?.name?.trim() || 'Visitante',
        viewerAvatar: viewer?.avatar_url,
        viewerHandle: viewer?.handle ? `@${viewer.handle}` : undefined,
        viewerCountry: viewer?.country_code,
      };
    });
}

/** Total de visitas (soma dos contadores por visitante). */
export function totalProfileViews(views: ProfileView[]): number {
  return views.reduce((sum, view) => sum + (Number(view.views_count) || 0), 0);
}
