import type { GroupCategory, GroupVisibility, Profile } from '../types';

/** `@usuario`: 3–24 caracteres, minúsculas, números, ponto e underline. */
export const HANDLE_PATTERN = /^[a-z0-9._]{3,24}$/;

export function normalizeHandle(value?: string | null): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 24);
}

export function isValidHandle(value?: string | null): boolean {
  return HANDLE_PATTERN.test(normalizeHandle(value));
}

/** Unicidade local: compara com todos os perfis, ignorando o próprio id. */
export function handleInUse(
  handle: string,
  profiles: Profile[],
  exceptId?: string | null,
): boolean {
  const clean = normalizeHandle(handle);
  if (!clean) return false;
  return profiles.some(
    (profile) => profile.id !== exceptId && normalizeHandle(profile.handle) === clean,
  );
}

export function isValidEmail(value?: string | null): boolean {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test((value ?? '').trim());
}

/** Instagram aceita `@perfil` ou URL; devolve só o handle. */
export function normalizeInstagram(value?: string | null): string {
  return (value ?? '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/[/?#].*$/, '')
    .replace(/[^a-zA-Z0-9._]/g, '')
    .slice(0, 30);
}

export function instagramUrl(value?: string | null): string | null {
  const handle = normalizeInstagram(value);
  return handle ? `https://instagram.com/${handle}` : null;
}

/** Link livre: aceita `site.com` e normaliza para https. */
export function normalizeLink(value?: string | null): string | null {
  const raw = (value ?? '').trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw.slice(0, 200);
  if (/^[\w-]+(\.[\w-]+)+/.test(raw)) return `https://${raw}`.slice(0, 200);
  return null;
}

export const GROUP_CATEGORIES: { key: GroupCategory; label: string }[] = [
  { key: 'nelore', label: 'Nelore' },
  { key: 'guzera', label: 'Guzerá' },
  { key: 'leiloes', label: 'Leilões MS' },
  { key: 'confinamento', label: 'Confinamento' },
  { key: 'transporte', label: 'Transporte' },
  { key: 'fronteira', label: 'Paraguai / BR' },
  { key: 'nutricao', label: 'Nutrição' },
  { key: 'geral', label: 'Geral' },
];

export function groupCategoryLabel(category: GroupCategory): string {
  return GROUP_CATEGORIES.find((item) => item.key === category)?.label ?? 'Geral';
}

export const GROUP_VISIBILITIES: { key: GroupVisibility; label: string; hint: string }[] = [
  { key: 'publico', label: 'Público', hint: 'Aparece para todos e qualquer um pode entrar.' },
  { key: 'privado', label: 'Privado', hint: 'Aparece na lista; entrada mediante pedido do dono.' },
];
