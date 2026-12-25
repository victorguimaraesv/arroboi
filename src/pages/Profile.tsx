import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CountryCode, ProfessionId, ProfileType } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import { Avatar } from '../components/PriceSparkline';
import { LegalNotice } from '../components/LegalNotice';
import { MediaImage } from '../components/MediaImage';
import { ConnectionsSheet } from '../components/ConnectionsSheet';
import { ProfileViewsSheet } from '../components/ProfileViewsSheet';
import { SuggestionList } from '../components/SuggestionList';
import { totalProfileViews } from '../lib/profileViews';
import { ImageCropSheet, type CropKind } from '../components/ImageCropSheet';
import {
  deleteLot,
  deletePost,
  myConnections,
  myGroups,
  saveAccount,
  setGroupMembership,
  setLotActive,
  setPostActive,
  setTheme,
  signInWithEmail,
  signInWithPassword,
  signOutAccount,
  signUpWithPassword,
  updateProfile,
} from '../lib/actions';
import { statesFor } from '../lib/geo';
import { formatDateTime, formatMoney } from '../lib/format';
import { MAX_LOT_PHOTO_BYTES, uploadImage } from '../lib/storage';
import { isValidWhatsApp, maskWhatsApp, normalizeWhatsApp } from '../lib/whatsapp';
import {
  handleInUse,
  instagramUrl,
  isValidHandle,
  normalizeHandle,
  normalizeInstagram,
} from '../lib/community';
import { isFeaturedActive, isLotVisible, lotStateLabel } from '../lib/lotStatus';
import { lotCover } from '../lib/media';
import { highlightWhatsAppUrl } from '../lib/commercial';
import {
  DEFAULT_PROFESSION_ID,
  PROFESSIONS,
  PROFESSION_GROUPS,
  isRuralProducer,
  normalizeProfessions,
  professionById,
  professionSpecialty,
} from '../data/professions';
import type { Profession } from '../data/professions';
import { BREEDS, MAX_BREEDS, normalizeBreeds } from '../data/breeds';
import {
  CATTLE_BREEDS,
  MANAGEMENT_TYPES,
  PRODUCTION_CYCLES,
  normalizeCattleBreeds,
  normalizeManagementTypes,
  normalizeProductionCycles,
  toggleCatalogValue,
} from '../data/ruralProfile';
import {
  AlertIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  HeartIcon,
  ImageIcon,
  MoonIcon,
  PlusIcon,
  SendIcon,
  SunIcon,
  TagIcon,
  WhatsAppIcon,
  XIcon,
} from '../components/Icons';

const TYPES: { key: ProfileType; label: string }[] = [
  { key: 'produtor', label: 'Produtor' },
  { key: 'leiloeira', label: 'Leiloeira / consignatária' },
  { key: 'corretor', label: 'Corretor' },
  { key: 'comprador', label: 'Comprador' },
];

/** Catálogo agrupado para o seletor (optgroups). Fonte: data/professions.ts. */
const PROFESSION_OPTIONS = PROFESSION_GROUPS.map((group) => ({
  group,
  items: PROFESSIONS.filter((profession) => profession.group === group.key),
}));


/** Grupo de chips multi-seleção do bloco "Produtor Rural" (mesmo visual das raças). */
function RuralTagGroup({
  label,
  catalog,
  selected,
  onToggle,
}: {
  label: string;
  catalog: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div>
      <span className="label mb-1 block">
        {label}
        {selected.length ? (
          <span className="ml-1 normal-case tracking-normal text-muted">({selected.length})</span>
        ) : null}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {catalog.map((value) => {
          const active = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              onClick={() => onToggle(value)}
              aria-pressed={active}
              className={
                active
                  ? 'rounded-full bg-invert px-2 py-[3px] text-[9.5px] font-semibold text-ink-invert'
                  : 'rounded-full border border-line px-2 py-[3px] text-[9.5px] font-medium text-muted'
              }
            >
              {value}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState(state.me.name);
  const [type, setType] = useState<ProfileType>(state.me.type);
  const [professions, setProfessions] = useState<ProfessionId[]>(() => {
    const saved = normalizeProfessions(state.me.professions);
    return saved.length ? saved : [DEFAULT_PROFESSION_ID];
  });
  const [country, setCountry] = useState<CountryCode>(state.me.country_code);
  const [uf, setUf] = useState(state.me.state);
  const [city, setCity] = useState(state.me.city);
  const [farm, setFarm] = useState(state.me.farm_name ?? '');
  const [bio, setBio] = useState(state.me.bio ?? '');
  const [breeds, setBreeds] = useState<string[]>(() => normalizeBreeds(state.me.breeds));
  // Identidade profissional do Produtor Rural (chips multi-seleção).
  const [productionCycles, setProductionCycles] = useState<string[]>(() =>
    normalizeProductionCycles(state.me.production_cycles),
  );
  const [managementTypes, setManagementTypes] = useState<string[]>(() =>
    normalizeManagementTypes(state.me.management_types),
  );
  const [cattleBreeds, setCattleBreeds] = useState<string[]>(() =>
    normalizeCattleBreeds(state.me.cattle_breeds),
  );
  /** Aviso inline da seção: substitui o toast flutuante, que cobria o formulário. */
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const [avatarUrl, setAvatarUrl] = useState(state.me.avatar_url ?? '');
  const [coverUrl, setCoverUrl] = useState(state.me.cover_url ?? '');
  const [photos, setPhotos] = useState<string[]>(state.me.photos ?? []);
  const [email, setEmail] = useState(state.me.email ?? '');
  const [authMode, setAuthMode] = useState<'entrar' | 'cadastrar'>('entrar');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  // E-mail que espera confirmação (link enviado): sobrevive a reload.
  const [pendingEmail, setPendingEmail] = useState<string>(() => {
    try {
      return window.localStorage.getItem('arroboi.pendingEmail') ?? '';
    } catch {
      return '';
    }
  });

  // Confirmação concluída (me.email preenchido): limpa o aviso de pendência.
  useEffect(() => {
    if (!state.me.email || !pendingEmail) return;
    setPendingEmail('');
    try {
      window.localStorage.removeItem('arroboi.pendingEmail');
    } catch {
      /* ignore */
    }
  }, [state.me.email, pendingEmail]);
  const [handle, setHandle] = useState(state.me.handle ?? '');
  const [instagram, setInstagram] = useState(state.me.instagram ?? '');
  const [links, setLinks] = useState<string[]>(state.me.links ?? []);
  const [linkDraft, setLinkDraft] = useState('');
  const [whatsappDraft, setWhatsappDraft] = useState('');
  const [whatsappError, setWhatsappError] = useState('');
  const [busy, setBusy] = useState(false);
  const [connectionsOpen, setConnectionsOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const profileViewsTotal = totalProfileViews(state.profileViews);
  const [crop, setCrop] = useState<{ file: File; kind: CropKind } | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const myLots = state.lots
    .filter((lot) => lot.origin === 'usuario')
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  /** Só lotes visíveis (ativos e não vencidos) — "Meus Lotes Ativos". */
  const activeLots = myLots.filter((lot) => isLotVisible(lot));
  const activeAlerts = state.alerts.filter((alert) => alert.is_active).length;
  const myPosts = state.posts.filter((post) => post.author_profile_id === state.me.id);
  const saved = state.lots.filter((lot) => state.liked[lot.id]);
  const connectionIds = myConnections();
  const connectedProfiles = state.profiles.filter((profile) => connectionIds.includes(profile.id));
  const joinedGroups = myGroups();
  const unreadMessages = state.conversations.reduce(
    (total, conversation) => total + conversation.unread,
    0,
  );

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /**
   * O formulário é montado com `useState(state.me...)`, mas a hidratação do
   * Supabase pode terminar depois do primeiro render. Se isso acontecesse com o
   * formulário vazio, um "Salvar" gravaria campos em branco por cima do perfil.
   * Aqui completamos **apenas os campos vazios**, uma vez, sem sobrescrever
   * nada que o usuário já tenha digitado.
   */
  const hydrationSynced = useRef(false);
  useEffect(() => {
    if (!state.hydrated || hydrationSynced.current) return;
    hydrationSynced.current = true;
    const remote = state.me;
    if (!name && remote.name) setName(remote.name);
    if (!farm && remote.farm_name) setFarm(remote.farm_name);
    if (!handle && remote.handle) setHandle(remote.handle);
    if (!email && remote.email) setEmail(remote.email);
    if (!city && remote.city) setCity(remote.city);
    if (!bio && remote.bio) setBio(remote.bio);
    if (!avatarUrl && remote.avatar_url) setAvatarUrl(remote.avatar_url);
    if (!coverUrl && remote.cover_url) setCoverUrl(remote.cover_url);
    if (!instagram && remote.instagram) setInstagram(remote.instagram);
    if (!photos.length && remote.photos?.length) setPhotos(remote.photos);
    if (!links.length && remote.links?.length) setLinks(remote.links);
    if (!breeds.length && remote.breeds?.length) setBreeds(normalizeBreeds(remote.breeds));
    if (!productionCycles.length && remote.production_cycles?.length) {
      setProductionCycles(normalizeProductionCycles(remote.production_cycles));
    }
    if (!managementTypes.length && remote.management_types?.length) {
      setManagementTypes(normalizeManagementTypes(remote.management_types));
    }
    if (!cattleBreeds.length && remote.cattle_breeds?.length) {
      setCattleBreeds(normalizeCattleBreeds(remote.cattle_breeds));
    }
    // `professions` só é preenchido se o usuário ainda não escolheu nada além do padrão.
    if (professions.length <= 1 && professions[0] === DEFAULT_PROFESSION_ID && remote.professions?.length) {
      setProfessions(remote.professions);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hydrated]);

  // Limpa o timer do aviso inline ao sair da tela.
  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'publicacoes' || hash === 'anuncios') {
      window.setTimeout(() => scrollToSection('publicacoes'), 80);
    }
  }, []);

  const pickImage = async (file: File | undefined, target: 'avatar' | 'cover' | 'gallery') => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > MAX_LOT_PHOTO_BYTES) {
      toast.show('Escolha uma imagem JPG/PNG/WebP de até 8 MB.');
      return;
    }
    // Avatar e capa passam pelo editor de enquadramento antes do upload.
    if (target === 'avatar' || target === 'cover') {
      setCrop({ file, kind: target });
      return;
    }
    setBusy(true);
    try {
      const url = await uploadImage(file, 'gallery', 1400);
      setPhotos((current) => [...current, url].slice(0, 12));
      toast.show('Imagem comprimida e anexada. Salve o perfil para aplicar.');
    } catch {
      toast.show('Não foi possível processar a imagem.');
    } finally {
      setBusy(false);
    }
  };

  /** Recebe o recorte já enquadrado pelo `ImageCropSheet`. */
  const applyCrop = async (blob: Blob) => {
    const kind = crop?.kind ?? 'avatar';
    setCrop(null);
    setBusy(true);
    try {
      const named = new File([blob], kind === 'avatar' ? 'avatar.jpg' : 'capa.jpg', {
        type: 'image/jpeg',
      });
      const url = await uploadImage(named, 'perfil', kind === 'avatar' ? 800 : 1600);
      if (kind === 'avatar') setAvatarUrl(url);
      else setCoverUrl(url);
      toast.show('Enquadramento aplicado. Salve o perfil para publicar.');
    } catch {
      toast.show('Não foi possível processar a imagem.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = normalizeHandle(handle);
  const handleValid = !handlePreview || isValidHandle(handlePreview);
  const handleTaken =
    Boolean(handlePreview) && handleInUse(handlePreview, state.profiles, state.me.id);

  const primaryProfession = professions[0] ?? DEFAULT_PROFESSION_ID;
  const secondaryProfession = professions[1] ?? '';

  const setPrimaryProfession = (id: ProfessionId) => {
    setProfessions((current) => {
      const secondary = current[1] && current[1] !== id ? [current[1]] : [];
      return [id, ...secondary];
    });
  };

  const setSecondaryProfession = (id: ProfessionId | '') => {
    setProfessions((current) => {
      const primary = current[0] ?? DEFAULT_PROFESSION_ID;
      if (!id || id === primary) return [primary];
      return [primary, id];
    });
  };

  /** Mostra o aviso dentro do card (nunca sobreposto ao formulário). */
  const flash = (kind: 'ok' | 'error', text: string) => {
    setNotice({ kind, text });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4200);
  };

  const toggleBreed = (breed: string) => {
    setBreeds((current) => {
      if (current.includes(breed)) return current.filter((item) => item !== breed);
      if (current.length >= MAX_BREEDS) return current;
      return normalizeBreeds([...current, breed]);
    });
  };

  const save = () => {
    if (handlePreview && !handleValid) {
      flash('error', '@usuario inválido: minúsculas, números, ponto ou underline (3–24).');
      return;
    }
    if (handleTaken) {
      flash('error', `@${handlePreview} já está em uso.`);
      return;
    }
    const cleanProfessions = normalizeProfessions(professions);
    const result = saveAccount({
      name: name.trim(),
      type,
      professions: cleanProfessions,
      // `specialty` é o campo que existe no Supabase: mantém o equivalente da
      // atuação principal para os filtros do marketplace não ficarem vazios.
      specialty: professionSpecialty(cleanProfessions) ?? state.me.specialty,
      country_code: country,
      state: uf,
      city: city.trim(),
      farm_name: farm.trim() || undefined,
      bio: bio.trim() || undefined,
      avatar_url: avatarUrl || undefined,
      cover_url: coverUrl || undefined,
      photos,
      breeds: normalizeBreeds(breeds),
      // Identidade profissional do Produtor Rural (migration 20261226).
      production_cycles: normalizeProductionCycles(productionCycles),
      management_types: normalizeManagementTypes(managementTypes),
      cattle_breeds: normalizeCattleBreeds(cattleBreeds),
      handle: handlePreview,
      email,
      instagram: instagram.trim() || undefined,
      links,
    });
    if (!result.ok) {
      flash('error', result.error ?? 'Não foi possível salvar.');
      return;
    }
    flash('ok', 'Conta atualizada.');
  };

  const rememberPending = (value: string) => {
    setPendingEmail(value);
    try {
      if (value) window.localStorage.setItem('arroboi.pendingEmail', value);
      else window.localStorage.removeItem('arroboi.pendingEmail');
    } catch {
      /* modo privado/quota: fica só em memória */
    }
  };

  /** Cadastro com e-mail + senha. Só marca "conectado" quando o Supabase devolve sessão. */
  const submitSignup = async () => {
    if (password !== passwordConfirm) {
      toast.show('As senhas não conferem.');
      return;
    }
    setAuthBusy(true);
    const result = await signUpWithPassword(email, password);
    setAuthBusy(false);
    if (!result.ok) {
      toast.show(result.error ?? 'Não foi possível criar a conta.');
      return;
    }
    setPassword('');
    setPasswordConfirm('');
    if (result.needsConfirmation) {
      rememberPending(email.trim().toLowerCase());
      toast.show('Conta criada. Confirme o e-mail pelo link que enviamos.');
      return;
    }
    rememberPending('');
    flash('ok', 'Conta criada e conectada neste dispositivo.');
  };

  /** Login com e-mail + senha. */
  const submitLogin = async () => {
    setAuthBusy(true);
    const result = await signInWithPassword(email, password);
    setAuthBusy(false);
    if (!result.ok) {
      toast.show(result.error ?? 'Não foi possível entrar.');
      return;
    }
    setPassword('');
    rememberPending('');
    toast.show('Sessão iniciada.');
  };

  /** Alternativa sem senha: link mágico por e-mail. */
  const submitMagicLink = async () => {
    setAuthBusy(true);
    const result = await signInWithEmail(email);
    setAuthBusy(false);
    if (!result.ok) {
      toast.show(result.error ?? 'Não foi possível enviar o link.');
      return;
    }
    if (result.needsConfirmation) {
      rememberPending(email.trim().toLowerCase());
      toast.show('Enviamos um link de acesso. Abra o link no e-mail para entrar.');
      return;
    }
    toast.show('E-mail conectado neste dispositivo.');
  };

  const saveWhatsapp = () => {
    const value = whatsappDraft.trim();
    if (!value) {
      setWhatsappError('Digite o número com DDI + DDD.');
      return;
    }
    if (!isValidWhatsApp(value)) {
      setWhatsappError('Número inválido. Use DDI + DDD + número (sem espaços).');
      return;
    }
    updateProfile({ whatsapp: normalizeWhatsApp(value) ?? undefined });
    setWhatsappDraft('');
    setWhatsappError('');
    toast.show('WhatsApp vinculado. O número não aparece na tela.');
  };

  const removeWhatsapp = () => {
    updateProfile({ whatsapp: undefined });
    setWhatsappDraft('');
    setWhatsappError('');
    toast.show('WhatsApp removido da conta.');
  };

  const addLink = () => {
    const value = linkDraft.trim();
    if (!value) return;
    setLinks((current) => Array.from(new Set([...current, value])).slice(0, 5));
    setLinkDraft('');
  };

  // Identidade: rótulos neutros quando a conta ainda não foi preenchida.
  const displayName = farm.trim() || name.trim() || 'Seu perfil';
  const handleLabel = handlePreview ? `@${handlePreview}` : 'Defina seu @usuario';
  const professionBadges = professions
    .map((id) => professionById(id))
    .filter((profession): profession is Profession => Boolean(profession));
  const placeLabel = city.trim()
    ? `${city.trim()}/${uf}`
    : (statesFor(country).find((option) => option.code === uf)?.name ?? 'Defina sua praça');
  const whatsappMask = maskWhatsApp(state.me.whatsapp);
  const whatsappUrl = state.me.whatsapp ? `https://wa.me/${state.me.whatsapp}` : null;

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <h1 className="text-[13.5px] font-semibold">Conta e perfil</h1>
        <Link to="/publicar" className="ml-auto btn-secondary px-2.5 py-1.5 text-[10px]">
          + Publicar
        </Link>
      </header>

      <main className="scroll-area px-4">
        {/* 1. Cabeçalho da rede profissional: banner + avatar + contadores. */}
        <section className="card mt-3 overflow-hidden">
          {/* Banner inteiro é o botão de capa (sem pílula flutuante cobrindo a foto). */}
          <button
            type="button"
            onClick={() => coverInput.current?.click()}
            aria-label={coverUrl ? 'Trocar capa do perfil' : 'Adicionar capa do perfil'}
            title={coverUrl ? 'Trocar capa do perfil' : 'Adicionar capa do perfil'}
            className="relative block h-24 w-full bg-surface-2"
          >
            {coverUrl ? (
              <img
                src={coverUrl}
                alt="Capa do perfil"
                className="h-full w-full object-cover"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[9.5px] text-faint">
                <ImageIcon size={16} />
                Capa opcional — toque para enviar
              </span>
            )}
          </button>
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => void pickImage(event.target.files?.[0], 'cover')}
          />

          <div className="px-3 pb-2.5">
            <div className="flex items-end gap-2.5">
              {/* Avatar circular clicável sobreposto ao banner (sem botão "Foto" por cima).
                  `relative z-10` é obrigatório: o banner é um botão com `position: relative`,
                  então sem z-index ele pintava por cima e cortava o topo do círculo. */}
              <button
                type="button"
                onClick={() => avatarInput.current?.click()}
                aria-label="Trocar foto de perfil"
                title="Trocar foto de perfil"
                className="relative z-10 -mt-8 shrink-0 overflow-hidden rounded-full border-2 border-app bg-app shadow-none active:scale-[0.98]"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Foto de perfil"
                    className="h-16 w-16 rounded-full object-cover"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <Avatar name={displayName} size={64} />
                )}
              </button>
              <div className="min-w-0 flex-1 pb-1 pl-0.5">
                <p className="truncate text-[14px] font-semibold leading-tight">{displayName}</p>
                <p className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                  <span className="min-w-0 truncate">{handleLabel}</span>
                  <span
                    className="shrink-0 rounded border border-line-strong px-1 py-[1px] text-[8px] font-semibold tracking-wide text-ink"
                    aria-label={`País ${country}`}
                  >
                    {country}
                  </span>
                  <span className="min-w-0 truncate">{placeLabel}</span>
                </p>
              </div>
              <input
                ref={avatarInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => void pickImage(event.target.files?.[0], 'avatar')}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1">
              {professionBadges.length ? (
                professionBadges.map((profession, index) => (
                  <span
                    key={profession.id}
                    className={
                      index === 0
                        ? 'inline-flex items-center rounded-full bg-invert px-2 py-[3px] text-[9px] font-semibold text-ink-invert'
                        : 'inline-flex items-center rounded-full border border-line px-2 py-[3px] text-[9px] font-medium text-muted'
                    }
                  >
                    {profession.short}
                  </span>
                ))
              ) : (
                <span className="text-[9.5px] text-faint">
                  Defina sua atuação na pecuária abaixo.
                </span>
              )}
              {state.me.is_verified ? (
                <span className="inline-flex items-center rounded-full border border-line px-2 py-[3px] text-[8.5px] uppercase tracking-wide text-muted">
                  verificado
                </span>
              ) : null}
            </div>

            <div className="mt-2.5 grid grid-cols-4 divide-x divide-line rounded-xl border border-line">
              <button
                type="button"
                onClick={() => setConnectionsOpen(true)}
                className="px-1 py-2 text-center"
              >
                <span className="block text-[13px] font-semibold leading-tight">
                  {connectedProfiles.length}
                </span>
                <span className="block text-[8.5px] text-muted">Conexões</span>
              </button>
              <Link to="/grupos" className="px-1 py-2 text-center">
                <span className="block text-[13px] font-semibold leading-tight">
                  {joinedGroups.length}
                </span>
                <span className="block text-[8.5px] text-muted">Grupos</span>
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('publicacoes')}
                className="px-1 py-2 text-center"
              >
                <span className="block text-[13px] font-semibold leading-tight">
                  {myLots.length + myPosts.length}
                </span>
                <span className="block text-[8.5px] text-muted">Anúncios</span>
              </button>
              <Link to="/mensagens" className="px-1 py-2 text-center">
                <span className="flex items-center justify-center gap-1 text-[13px] font-semibold leading-tight">
                  <SendIcon size={12} />
                  {unreadMessages}
                </span>
                <span className="block text-[8.5px] text-muted">Mensagens</span>
              </Link>
            </div>

            {/* Classificados fora do escopo imediato: aviso discreto, sem rota e sem link. */}
            <p className="mt-2 flex items-center gap-1.5 text-[9.5px] text-muted">
              <TagIcon size={11} />
              <span className="font-medium">Classificados</span>
              <span className="min-w-0 truncate text-faint">· caminhões, vagas e emprego</span>
              <span className="ml-auto shrink-0 rounded-full border border-line px-1.5 py-[1px] text-[8px] uppercase tracking-wide text-faint">
                em breve
              </span>
            </p>
          </div>
        </section>

        {/* Visitas ao perfil: números reais de `profile_views` (estado vazio honesto). */}
        <button
          type="button"
          onClick={() => setViewsOpen(true)}
          className="card mt-3 flex w-full items-center gap-2.5 p-3 text-left"
          aria-label="Quem viu meu perfil"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line">
            <EyeIcon size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold">Quem viu meu perfil</span>
            <span className="block text-[10px] text-muted">
              {profileViewsTotal
                ? `${profileViewsTotal} ${profileViewsTotal === 1 ? 'visita' : 'visitas'} · ${
                    state.profileViews.length
                  } ${state.profileViews.length === 1 ? 'pessoa' : 'pessoas'}`
                : 'Nenhuma visita registrada ainda'}
            </span>
          </span>
          <ChevronRightIcon size={14} className="text-muted" />
        </button>

        {/* Sugestões de conexão: tags em comum + sinergia de cadeia + praça. */}
        <section className="card mt-3 p-3" aria-label="Sugestões de conexão">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold">Sugestões para você</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                Perfis parecidos por raça, manejo, ciclo e praça.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConnectionsOpen(true)}
              className="shrink-0 text-[9.5px] underline underline-offset-2"
            >
              Ver todas
            </button>
          </div>
          <div className="mt-2">
            <SuggestionList limit={3} />
          </div>
        </section>

        {/* 2. Identidade profissional: capa/foto ficam no topo; aqui ficam os campos. */}
        <section className="card mt-3 space-y-2.5 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold">Identidade profissional</p>
            <span className="text-[9px] text-faint">capa e foto no topo</span>
          </div>

          {/* Aviso inline (aria-live): nunca sobrepõe os campos desta seção. */}
          {notice ? (
            <p
              role="status"
              aria-live="polite"
              className={
                notice.kind === 'ok'
                  ? 'rounded-lg border border-line-strong px-2.5 py-2 text-[10px] font-medium text-ink'
                  : 'rounded-lg border border-dashed border-line-strong px-2.5 py-2 text-[10px] font-medium text-ink'
              }
            >
              {notice.text}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Atuação principal</span>
              <select
                value={primaryProfession}
                onChange={(event) => setPrimaryProfession(event.target.value as ProfessionId)}
                className="field"
                aria-label="Atuação principal na pecuária"
              >
                {PROFESSION_OPTIONS.map(({ group, items }) => (
                  <optgroup key={group.key} label={group.label}>
                    {items.map((profession) => (
                      <option key={profession.id} value={profession.id}>
                        {profession.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Atuação secundária</span>
              <select
                value={secondaryProfession}
                onChange={(event) =>
                  setSecondaryProfession(event.target.value as ProfessionId | '')
                }
                className="field"
                aria-label="Atuação secundária na pecuária"
              >
                <option value="">Nenhuma</option>
                {PROFESSION_OPTIONS.map(({ group, items }) => (
                  <optgroup key={group.key} label={group.label}>
                    {items
                      .filter((profession) => profession.id !== primaryProfession)
                      .map((profession) => (
                        <option key={profession.id} value={profession.id}>
                          {profession.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
          <p className="text-[9px] leading-relaxed text-faint">
            A principal vira o badge do perfil; a secundária aparece ao lado, em contorno. Dá para
            trocar quando a atuação mudar.
          </p>

          <label className="block">
            <span className="label mb-1 block">Nome / razão social</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="field"
              placeholder="Seu nome ou o nome da fazenda"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Tipo de conta</span>
              <select
                value={type}
                onChange={(event) => setType(event.target.value as ProfileType)}
                className="field"
                aria-label="Tipo de conta no marketplace"
              >
                {TYPES.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Fazenda principal</span>
              <input
                value={farm}
                onChange={(event) => setFarm(event.target.value)}
                className="field"
                placeholder="Aparece no feed"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">País</span>
              <select
                value={country}
                onChange={(event) => {
                  const value = event.target.value as CountryCode;
                  setCountry(value);
                  setUf(statesFor(value)[0]?.code ?? '');
                }}
                className="field"
              >
                <option value="BR">Brasil</option>
                <option value="PY">Paraguai</option>
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Estado / Depto</span>
              <select value={uf} onChange={(event) => setUf(event.target.value)} className="field">
                {statesFor(country).map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label mb-1 block">Cidade</span>
            <input value={city} onChange={(event) => setCity(event.target.value)} className="field" />
          </label>

          <label className="block">
            <span className="label mb-1 block">Bio curta</span>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={2}
              maxLength={220}
              className="field resize-none"
              placeholder="O que você faz, onde atua e como negocia"
            />
          </label>

          <div>
            <span className="label mb-1 block">Raças em destaque</span>
            <div className="flex flex-wrap gap-1.5">
              {BREEDS.map((breed) => {
                const active = breeds.includes(breed);
                return (
                  <button
                    key={breed}
                    type="button"
                    onClick={() => toggleBreed(breed)}
                    aria-pressed={active}
                    className={
                      active
                        ? 'rounded-full bg-invert px-2 py-[3px] text-[9.5px] font-semibold text-ink-invert'
                        : 'rounded-full border border-line px-2 py-[3px] text-[9.5px] font-medium text-muted'
                    }
                  >
                    {breed}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[9px] leading-relaxed text-faint">
              {breeds.length}/{MAX_BREEDS} selecionadas — aparecem no perfil e ajudam no cruzamento com
              os lotes do feed.
            </p>
          </div>

          {/* Identidade profissional do Produtor Rural: só para quem tem a atuação. */}
          {isRuralProducer(professions) ? (
            <div
              className="space-y-2.5 rounded-xl border border-line p-2.5"
              data-section="produtor-rural"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold">Perfil de Produtor Rural</p>
                <span className="text-[8.5px] uppercase tracking-wide text-faint">
                  vira tag no perfil
                </span>
              </div>
              <RuralTagGroup
                label="Ciclos de produção"
                catalog={PRODUCTION_CYCLES}
                selected={productionCycles}
                onToggle={(value) =>
                  setProductionCycles((current) =>
                    toggleCatalogValue(PRODUCTION_CYCLES, current, value),
                  )
                }
              />
              <RuralTagGroup
                label="Manejo"
                catalog={MANAGEMENT_TYPES}
                selected={managementTypes}
                onToggle={(value) =>
                  setManagementTypes((current) =>
                    toggleCatalogValue(MANAGEMENT_TYPES, current, value),
                  )
                }
              />
              <RuralTagGroup
                label="Raças do rebanho"
                catalog={CATTLE_BREEDS}
                selected={cattleBreeds}
                onToggle={(value) =>
                  setCattleBreeds((current) => toggleCatalogValue(CATTLE_BREEDS, current, value))
                }
              />
              <p className="text-[9px] leading-relaxed text-faint">
                Aparecem como tags clicáveis no seu perfil e melhoram as sugestões de conexão
                (ex.: Nelore · RIP · MS).
              </p>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-2.5 py-2 text-[9.5px] leading-relaxed text-muted">
              Selecione “Produtor Rural” na atuação para informar ciclos de produção, manejo e raças
              do rebanho.
            </p>
          )}

          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="btn-primary w-full text-[12px] disabled:opacity-60"
          >
            {busy ? 'Processando imagem…' : 'Salvar perfil'}
          </button>
          <p className="text-[9px] leading-relaxed text-faint">
            Salva conta, @usuario, atuações, capa, foto e galeria de uma vez.
          </p>
        </section>

        {/* 3. Funcionalidades & Atividade: Meus Lotes Ativos (só dado real; vazio é vazio). */}
        <section className="card mt-3 p-3" aria-label="Funcionalidades e atividade">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold">Funcionalidades &amp; Atividade</p>
            <Link to="/publicar" className="text-[9.5px] underline underline-offset-2">
              + Publicar
            </Link>
          </div>
          <p className="mt-0.5 text-[9.5px] text-muted">Meus Lotes Ativos</p>

          <ul className="mt-2 space-y-2">
            {activeLots.map((lot) => (
              <li key={lot.id} className="rounded-xl border border-line p-2">
                <Link to={`/lote/${lot.id}`} className="flex items-center gap-2">
                  <MediaImage
                    src={lotCover(lot)}
                    alt=""
                    loading="lazy"
                    className="h-11 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="min-w-0 truncate text-[11px] font-semibold">{lot.title}</span>
                      {isFeaturedActive(lot) ? (
                        <span className="shrink-0 rounded bg-invert px-1 py-[1px] text-[8px] font-semibold uppercase tracking-wide text-ink-invert">
                          Destaque
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[9px] text-muted">
                      {lot.city}/{lot.state} • {formatDateTime(lot.created_at, lot.country_code)}
                    </span>
                  </span>
                  <ChevronRightIcon size={12} className="shrink-0 text-faint" />
                </Link>
              </li>
            ))}
          </ul>

          {activeLots.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-line px-3 py-2 text-[10px] leading-relaxed text-muted">
              Nenhum lote ativo agora.{' '}
              {myLots.length
                ? 'Os anúncios pausados ou encerrados continuam listados em Publicações.'
                : 'Publique uma venda direta ou um leilão para aparecer aqui.'}
            </p>
          ) : null}
        </section>

        {/* 4. Acesso e conta: e-mail (Supabase Auth) + @usuario único. */}
        <section className="card mt-3 space-y-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold">Acesso e conta</p>
            <span className="rounded-full border border-line px-1.5 py-0.5 text-[8.5px] uppercase tracking-wide text-muted">
              {state.me.email
                ? 'e-mail vinculado'
                : pendingEmail
                  ? 'pendente de confirmação'
                  : 'sessão local'}
            </span>
          </div>

          {!state.me.email ? (
            <>
              {pendingEmail ? (
                <p
                  role="status"
                  className="rounded-xl border border-line px-2.5 py-2 text-[10px] leading-relaxed text-muted"
                >
                  <strong className="text-ink">Confirme seu e-mail.</strong> Enviamos um link para{' '}
                  <span className="font-medium text-ink">{pendingEmail}</span>. Abra o link (ele
                  volta para esta tela) para ativar a conta. Não chegou?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(pendingEmail);
                      void submitMagicLink();
                    }}
                    className="font-medium underline underline-offset-2"
                  >
                    Reenviar link
                  </button>
                </p>
              ) : null}

              <div className="flex overflow-hidden rounded-full border border-line">
                <button
                  type="button"
                  onClick={() => setAuthMode('entrar')}
                  className={`flex-1 px-2 py-1.5 text-[10.5px] ${
                    authMode === 'entrar'
                      ? 'bg-invert font-semibold text-ink-invert'
                      : 'text-muted'
                  }`}
                  aria-pressed={authMode === 'entrar'}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('cadastrar')}
                  className={`flex-1 px-2 py-1.5 text-[10.5px] ${
                    authMode === 'cadastrar'
                      ? 'bg-invert font-semibold text-ink-invert'
                      : 'text-muted'
                  }`}
                  aria-pressed={authMode === 'cadastrar'}
                >
                  Criar conta
                </button>
              </div>

              <label className="block">
                <span className="label mb-1 block">E-mail</span>
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field"
                  inputMode="email"
                  autoCapitalize="none"
                  placeholder="seu@email.com"
                  aria-label="E-mail da conta"
                />
              </label>
              <label className="block">
                <span className="label mb-1 block">Senha</span>
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field"
                  type="password"
                  autoComplete={authMode === 'cadastrar' ? 'new-password' : 'current-password'}
                  placeholder={authMode === 'cadastrar' ? 'mínimo 8 caracteres' : 'sua senha'}
                  aria-label="Senha"
                />
              </label>

              {authMode === 'cadastrar' ? (
                <label className="block">
                  <span className="label mb-1 block">Confirmar senha</span>
                  <input
                    value={passwordConfirm}
                    onChange={(event) => setPasswordConfirm(event.target.value)}
                    className="field"
                    type="password"
                    autoComplete="new-password"
                    placeholder="repita a senha"
                    aria-label="Confirmar senha"
                  />
                </label>
              ) : null}

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void (authMode === 'cadastrar' ? submitSignup() : submitLogin())}
                className="btn-primary w-full text-[11.5px] disabled:opacity-60"
              >
                {authBusy
                  ? 'Aguarde…'
                  : authMode === 'cadastrar'
                    ? 'Criar conta com senha'
                    : 'Entrar com senha'}
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void submitMagicLink()}
                className="btn-secondary w-full text-[11px] disabled:opacity-60"
              >
                Receber link de acesso por e-mail
              </button>

              <p className="text-[9px] leading-relaxed text-faint">
                Senha de 8+ caracteres com letras e números. O cadastro envia um link de
                confirmação para o seu e-mail, que retorna para esta tela (/perfil). Sem senha, o
                link por e-mail funciona como alternativa. Se o servidor não responder, a sessão
                fica local neste dispositivo.
              </p>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-[11px]">{state.me.email}</p>
              <button
                type="button"
                onClick={() => {
                  signOutAccount();
                  setEmail('');
                  setPassword('');
                  setPasswordConfirm('');
                  rememberPending('');
                  toast.show('Sessão encerrada.');
                }}
                className="shrink-0 rounded-full border border-line px-2 py-1 text-[9px]"
              >
                Sair
              </button>
            </div>
          )}

          <label className="block">
            <span className="label mb-1 block">@usuario (único)</span>
            <input
              value={handle}
              onChange={(event) => setHandle(event.target.value)}
              className="field"
              placeholder="seu.usuario"
              inputMode="text"
              autoCapitalize="none"
              spellCheck={false}
              aria-label="@usuario"
            />
          </label>
          {handlePreview ? (
            <p
              className={`text-[9.5px] ${!handleValid || handleTaken ? 'text-muted' : 'text-ink'}`}
            >
              {!handleValid
                ? '@usuario inválido: minúsculas, números, ponto ou underline (3–24).'
                : handleTaken
                  ? `@${handlePreview} já está em uso.`
                  : `@${handlePreview} disponível.`}
            </p>
          ) : (
            <p className="text-[9.5px] text-faint">
              Escolha o @usuario que aparece nas conexões, grupos e publicações.
            </p>
          )}

          {/* Número/Contato e Chat por lote: estado real, sem formulário duplicado. */}
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li>
              <a href="#contato" className="flex items-center gap-2 px-2.5 py-2">
                <WhatsAppIcon size={13} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium">Número / Contato</span>
                  <span className="block truncate text-[9.5px] text-muted">
                    {state.me.whatsapp
                      ? whatsappMask
                        ? `vinculado ${whatsappMask}`
                        : 'vinculado'
                      : 'nenhum número — anúncios usam o chat do app'}
                  </span>
                </span>
                <ChevronRightIcon size={12} className="shrink-0 text-faint" />
              </a>
            </li>
            <li>
              <Link to="/mensagens" className="flex items-center gap-2 px-2.5 py-2">
                <SendIcon size={13} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium">Chat por lote</span>
                  <span className="block truncate text-[9.5px] text-muted">
                    {state.conversations.length} conversa(s)
                    {unreadMessages ? ` • ${unreadMessages} não lida(s)` : ''}
                  </span>
                </span>
                <ChevronRightIcon size={12} className="shrink-0 text-faint" />
              </Link>
            </li>
          </ul>
        </section>

        {/* 5. WhatsApp: só o estado na tela — nunca o número completo. */}
        <section id="contato" className="card mt-3 space-y-2 scroll-mt-3 p-3" data-section="whatsapp">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold">
              <WhatsAppIcon size={13} /> WhatsApp vinculado
            </p>
            <span
              className={
                state.me.whatsapp
                  ? 'rounded-full bg-invert px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-ink-invert'
                  : 'rounded-full border border-line px-1.5 py-0.5 text-[8.5px] uppercase tracking-wide text-muted'
              }
            >
              {state.me.whatsapp ? 'Vinculado' : 'Não vinculado'}
            </span>
          </div>

          <p className="text-[9.5px] leading-relaxed text-muted">
            {whatsappMask
              ? `Vinculado ${whatsappMask} — só os últimos 4 dígitos aparecem na tela. O contato abre direto no WhatsApp.`
              : state.me.whatsapp
                ? 'Número vinculado. O contato abre direto no WhatsApp; o número não é exibido.'
                : 'Nenhum número vinculado. Sem WhatsApp, seus anúncios usam o chat do app.'}
          </p>

          {whatsappUrl ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line-strong px-2.5 text-[9.5px] font-semibold"
              >
                Abrir no WhatsApp <ChevronRightIcon size={11} />
              </a>
              <button
                type="button"
                onClick={removeWhatsapp}
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line px-2.5 text-[9.5px] text-muted"
              >
                <XIcon size={11} /> Remover
              </button>
            </div>
          ) : null}

          <div className="flex items-center gap-1.5">
            <input
              value={whatsappDraft}
              onChange={(event) => setWhatsappDraft(event.target.value)}
              className="field flex-1"
              inputMode="tel"
              autoComplete="off"
              placeholder={state.me.whatsapp ? 'Novo número para trocar' : 'DDI + DDD + número'}
              aria-label="WhatsApp (não exibido na tela)"
            />
            <button
              type="button"
              onClick={saveWhatsapp}
              className="btn-primary min-h-11 px-3 text-[10.5px]"
            >
              {state.me.whatsapp ? 'Trocar' : 'Vincular'}
            </button>
          </div>
          {whatsappError ? <p className="text-[9.5px] text-muted">{whatsappError}</p> : null}
        </section>

        {/* Configurações e Alertas: alertas de praça + modo de visualização. */}
        <section className="card mt-3 p-3" aria-label="Configurações e alertas">
          <p className="text-[12px] font-semibold">Configurações e Alertas</p>

          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
            <li>
              <Link to="/alertas" className="flex items-center gap-2 px-2.5 py-2">
                <AlertIcon size={13} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium">Alertas de praça</span>
                  <span className="block truncate text-[9.5px] text-muted">
                    {activeAlerts
                      ? `${activeAlerts} ativo(s) • ${state.location.label}`
                      : `nenhum ativo • praça ${state.location.label}`}
                  </span>
                </span>
                <ChevronRightIcon size={12} className="shrink-0 text-faint" />
              </Link>
            </li>
            <li className="px-2.5 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  {state.theme === 'dark' ? (
                    <MoonIcon size={13} className="shrink-0 text-muted" />
                  ) : (
                    <SunIcon size={13} className="shrink-0 text-muted" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-[11px] font-medium">Modo de visualização</span>
                    <span className="block truncate text-[9.5px] text-muted">
                      {state.theme === 'dark' ? 'Modo Escuro ativo' : 'Modo Claro ativo'} • salvo neste
                      dispositivo
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 overflow-hidden rounded-full border border-line">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    aria-pressed={state.theme === 'light'}
                    className={`flex items-center gap-1 px-2 py-1 text-[9.5px] ${
                      state.theme === 'light'
                        ? 'bg-invert font-semibold text-ink-invert'
                        : 'text-muted'
                    }`}
                  >
                    <SunIcon size={11} /> Claro
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    aria-pressed={state.theme === 'dark'}
                    className={`flex items-center gap-1 px-2 py-1 text-[9.5px] ${
                      state.theme === 'dark'
                        ? 'bg-invert font-semibold text-ink-invert'
                        : 'text-muted'
                    }`}
                  >
                    <MoonIcon size={11} /> Escuro
                  </button>
                </span>
              </div>
            </li>
          </ul>
        </section>

        {/* 6. Redes e links. */}
        <section className="card mt-3 space-y-2 p-3">
          <p className="text-[12px] font-semibold">Redes e links</p>
          <label className="block">
            <span className="label mb-1 block">Instagram</span>
            <input
              value={instagram}
              onChange={(event) => setInstagram(event.target.value)}
              className="field"
              placeholder="@seuperfil"
              autoCapitalize="none"
              aria-label="Instagram"
            />
          </label>
          {instagram.trim() ? (
            <a
              href={instagramUrl(instagram) ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[9.5px] underline underline-offset-2"
            >
              {`instagram.com/${normalizeInstagram(instagram)}`}
            </a>
          ) : null}
          <div className="flex items-center gap-1.5">
            <input
              value={linkDraft}
              onChange={(event) => setLinkDraft(event.target.value)}
              className="field flex-1"
              placeholder="site, YouTube, Facebook..."
              aria-label="Link adicional"
            />
            <button
              type="button"
              onClick={addLink}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line-strong px-2.5 text-[10px] font-semibold"
            >
              <PlusIcon size={12} /> Link
            </button>
          </div>
          {links.length ? (
            <ul className="flex flex-wrap gap-1">
              {links.map((link) => (
                <li
                  key={link}
                  className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[9px]"
                >
                  <span className="max-w-[140px] truncate">{link.replace(/^https?:\/\//, '')}</span>
                  <button
                    type="button"
                    aria-label={`Remover link ${link}`}
                    onClick={() => setLinks((current) => current.filter((item) => item !== link))}
                  >
                    <XIcon size={10} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>


        <section className="card mt-3 space-y-2 p-3" data-section="gallery">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold">Galeria de animais</p>
            <span className="text-[9px] text-faint">{photos.length}/12</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {photos.map((photo) => (
              <div key={photo} className="relative overflow-hidden rounded-lg border border-line">
                <img src={photo} alt="Foto de animal" className="h-20 w-full object-cover" />
                <button
                  type="button"
                  aria-label="Remover foto"
                  onClick={() => setPhotos((current) => current.filter((item) => item !== photo))}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white"
                >
                  <XIcon size={11} />
                </button>
              </div>
            ))}
            {photos.length < 12 ? (
              <button
                type="button"
                onClick={() => galleryInput.current?.click()}
                className="flex h-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-[9px] text-muted"
              >
                <ImageIcon size={16} />
                Adicionar
              </button>
            ) : null}
          </div>
          <input
            ref={galleryInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              files.slice(0, 12 - photos.length).forEach((file) => void pickImage(file, 'gallery'));
              event.target.value = '';
            }}
          />
          <p className="text-[9px] leading-relaxed text-faint">
            Fotos comprimidas no aparelho antes de salvar. Com Supabase, vão para o Storage.
          </p>
        </section>

        <section className="card mt-3 p-3" data-section="community">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold">Grupos e comunidade</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                Fóruns gratuitos por interesse (Nelore, Guzerá, leilões, frete...).
              </p>
            </div>
            <Link to="/grupos" className="text-[9.5px] underline underline-offset-2">
              Ver todos
            </Link>
          </div>
          <ul className="mt-2 space-y-1.5">
            {joinedGroups.slice(0, 4).map((group) => (
              <li key={group.id} className="flex items-center gap-2 rounded-xl border border-line px-2 py-1.5">
                <Link to={`/grupos/${group.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-medium">{group.name}</span>
                  <span className="block truncate text-[9px] text-muted">
                    @{group.owner_handle} • membro
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const result = setGroupMembership(group.id, false);
                    toast.show(result.ok ? 'Você saiu do grupo.' : (result.error ?? 'Não foi possível.'));
                  }}
                  className="rounded-full border border-line px-2 py-1 text-[9px] text-muted"
                >
                  Sair
                </button>
              </li>
            ))}
            {joinedGroups.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line px-3 py-2 text-[10px] text-muted">
                Você ainda não entrou em nenhum grupo. Explore em{' '}
                <Link to="/grupos" className="underline underline-offset-2">
                  /grupos
                </Link>
                .
              </li>
            ) : null}
          </ul>
        </section>


        <section id="publicacoes" className="card mt-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold">Publicações no feed</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                Venda, leilão ou comunicado — publica na hora, sem plano.
              </p>
            </div>
            <span className="text-[9px] text-faint">
              {myLots.length + myPosts.length} no total
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <Link to="/publicar?kind=venda" className="btn-secondary justify-center px-1 text-[9.5px]">
              Venda
            </Link>
            <Link to="/publicar?kind=leilao" className="btn-secondary justify-center px-1 text-[9.5px]">
              Leilão
            </Link>
            <Link to="/publicar?kind=aviso" className="btn-secondary justify-center px-1 text-[9.5px]">
              Aviso
            </Link>
          </div>

          <ul className="mt-2 space-y-2">
            {myLots.map((lot) => {
              const stateLabel = lotStateLabel(lot);
              return (
                <li key={lot.id} className="rounded-xl border border-line p-2">
                  <div className="flex items-center gap-2">
                    <MediaImage
                      src={lotCover(lot)}
                      alt=""
                      loading="lazy"
                      className="h-10 w-12 rounded-lg object-cover"
                    />
                    <Link to={`/lote/${lot.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-semibold">{lot.title}</span>
                      <span className="block text-[9px] text-muted">
                        {lot.source_type === 'leilao' ? 'Leilão' : 'Venda'} •{' '}
                        {lot.price_on_request
                          ? 'preço a combinar'
                          : formatMoney(lot.price, lot.currency)}{' '}
                        • {stateLabel}
                        {isFeaturedActive(lot) ? ' • destaque' : ''}
                      </span>
                    </Link>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-1.5">
                    <Link
                      to={`/publicar?edit=${lot.id}`}
                      className="rounded-lg border border-line px-2 py-1 text-[9px]"
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setLotActive(lot.id, !lot.is_active);
                        toast.show(lot.is_active ? 'Anúncio pausado.' : 'Anúncio reativado.');
                      }}
                      className="rounded-lg border border-line px-2 py-1 text-[9px]"
                    >
                      {lot.is_active ? 'Pausar' : 'Reativar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !window.confirm(
                            'Encerrar este anúncio? Ele sai do feed e vai para o histórico.',
                          )
                        )
                          return;
                        setLotActive(lot.id, false);
                        toast.show('Anúncio encerrado e movido para o histórico.');
                      }}
                      className="rounded-lg border border-line px-2 py-1 text-[9px]"
                    >
                      Encerrar
                    </button>
                    <a
                      href={highlightWhatsAppUrl({
                        intent: 'destaque',
                        lot: { id: lot.id, title: lot.title, city: lot.city, state: lot.state },
                        name: displayName,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-line-strong px-2 py-1 text-[9px] font-semibold"
                    >
                      Destacar no WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm('Excluir este anúncio definitivamente?')) return;
                        deleteLot(lot.id);
                        toast.show('Anúncio excluído.');
                      }}
                      className="rounded-lg border border-line px-2 py-1 text-[9px] text-muted"
                    >
                      Excluir
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {myLots.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-line px-3 py-2 text-[10px] text-muted">
              Nenhum anúncio publicado. Comece por uma venda direta ou um leilão.
            </p>
          ) : null}
        </section>


        <section className="card mt-3 p-3">
          <p className="text-[12px] font-semibold">Comunicados</p>
          <ul className="mt-2 space-y-2">
            {myPosts.map((post) => (
              <li key={post.id} className="rounded-xl border border-line p-2">
                <div className="flex items-center gap-2">
                  {post.media_urls[0] ? (
                    <MediaImage
                      src={post.media_urls[0]}
                      alt=""
                      className="h-10 w-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-10 w-12 rounded-lg bg-surface-2" />
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold">{post.title}</span>
                    <span className="block text-[9px] text-muted">
                      Comunicado • {post.is_active ? 'ativo' : 'pausado'} • {post.city}/{post.state}
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-1.5">
                  <Link
                    to={`/publicar?kind=aviso&edit=${post.id}`}
                    className="rounded-lg border border-line px-2 py-1 text-[9px]"
                  >
                    Editar
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setPostActive(post.id, !post.is_active);
                      toast.show(post.is_active ? 'Comunicado pausado.' : 'Comunicado reativado.');
                    }}
                    className="rounded-lg border border-line px-2 py-1 text-[9px]"
                  >
                    {post.is_active ? 'Pausar' : 'Reativar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm('Excluir este comunicado?')) return;
                      deletePost(post.id);
                      toast.show('Comunicado excluído.');
                    }}
                    className="rounded-lg border border-line px-2 py-1 text-[9px] text-muted"
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
            {myPosts.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line px-3 py-2 text-[10px] text-muted">
                Nenhum comunicado. Use para avisar pesagem, mudança de data ou bastidor do lote.
              </li>
            ) : null}
          </ul>
        </section>

        <section className="card mt-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold">Destaque e patrocínio</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                Sem plano e sem mensalidade: fale direto com a equipe.
              </p>
            </div>
            <Link to="/comercial" className="text-[9.5px] underline underline-offset-2">
              Contato
            </Link>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a
              href={highlightWhatsAppUrl({ intent: 'patrocinio', name: displayName, segment: 'patrocínio' })}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary justify-center text-[10px]"
            >
              WhatsApp oficial
            </a>
            <Link to="/comercial?intent=patrocinio" className="btn-secondary justify-center text-[10px]">
              Ver contatos
            </Link>
          </div>
        </section>

        <section className="mt-3 grid grid-cols-2 gap-2">
          <Link to="/salvos" className="card flex items-center gap-2 p-3">
            <HeartIcon size={16} />
            <span className="flex-1 text-[11.5px] font-medium">Salvos</span>
            <span className="text-[9.5px] text-faint">{saved.length}</span>
          </Link>
          <Link to="/mensagens" className="card flex items-center gap-2 p-3">
            <TagIcon size={16} />
            <span className="flex-1 text-[11.5px] font-medium">Conversas</span>
            <span className="text-[9.5px] text-faint">{state.conversations.length}</span>
          </Link>
        </section>

        <section className="card mt-3 divide-y divide-line overflow-hidden">
          {state.conversations.map((conversation) => (
            <Link
              key={conversation.id}
              to={`/mensagens/${conversation.id}`}
              className="flex items-center gap-2 px-3 py-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-medium">
                  {conversation.participant_name}
                </span>
                <span className="block truncate text-[9.5px] text-muted">
                  {conversation.lot_title}
                </span>
              </span>
              <ChevronRightIcon size={12} className="text-faint" />
            </Link>
          ))}
        </section>

        <div className="mt-3 pb-2">
          <LegalNotice variant="footer" />
        </div>
      </main>

      <ConnectionsSheet
        open={connectionsOpen}
        onClose={() => setConnectionsOpen(false)}
        connected={connectedProfiles}
        onToast={(message) => toast.show(message)}
      />
      <ProfileViewsSheet open={viewsOpen} onClose={() => setViewsOpen(false)} />
      <ImageCropSheet
        open={Boolean(crop)}
        file={crop?.file ?? null}
        kind={crop?.kind ?? 'avatar'}
        onCancel={() => setCrop(null)}
        onConfirm={(blob) => void applyCrop(blob)}
      />
    </>
  );
}

