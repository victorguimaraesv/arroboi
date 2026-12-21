import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CountryCode, ProfileType } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import { Avatar } from '../components/PriceSparkline';
import { LegalNotice } from '../components/LegalNotice';
import { setLotActive, updateProfile } from '../lib/actions';
import { statesFor } from '../lib/geo';
import { formatMoney } from '../lib/format';
import { BoostPlans } from '../components/BoostPlans';
import { PixCheckoutSheet } from '../components/PixCheckoutSheet';
import { PRICING_PLANS, type PricePlan } from '../data/sponsors';
import { ChevronLeftIcon, ChevronRightIcon, HeartIcon, TagIcon } from '../components/Icons';

const TYPES: ProfileType[] = ['produtor', 'comprador', 'corretor', 'leiloeira'];

export default function ProfilePage() {
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState(state.me.name);
  const [type, setType] = useState<ProfileType>(state.me.type);
  const [country, setCountry] = useState<CountryCode>(state.me.country_code);
  const [uf, setUf] = useState(state.me.state);
  const [city, setCity] = useState(state.me.city);
  const [farm, setFarm] = useState(state.me.farm_name ?? '');
  const [whatsapp, setWhatsapp] = useState(state.me.whatsapp ?? '');
  const [bio, setBio] = useState(state.me.bio ?? '');
  const [checkoutPlan, setCheckoutPlan] = useState<PricePlan | null>(null);
  const [checkoutLotId, setCheckoutLotId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (window.location.hash === '#anuncios') {
      document.getElementById('anuncios')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const myLots = state.lots.filter((lot) => lot.origin === 'usuario');
  const saved = state.lots.filter((lot) => state.liked[lot.id]);

  const save = () => {
    if (name.trim().length < 2) {
      toast.show('Informe seu nome.');
      return;
    }
    updateProfile({
      name: name.trim(),
      type,
      country_code: country,
      state: uf,
      city,
      farm_name: farm.trim() || undefined,
      whatsapp: whatsapp.replace(/\D/g, '') || undefined,
      bio: bio.trim() || undefined,
    });
    toast.show('Perfil atualizado.');
  };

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
        <h1 className="text-[13.5px] font-semibold">Meu perfil</h1>
      </header>

      <main className="scroll-area px-4">
        <section className="card mt-3 flex items-center gap-2.5 p-3">
          <Avatar name={name} country={country} size={46} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{name || 'Seu nome'}</p>
            <p className="text-[10px] text-muted">
              {type} • {city}/{uf} • {country}
            </p>
          </div>
          <span className="rounded border border-line px-1.5 py-0.5 text-[8.5px] text-muted">
            {state.me.is_verified ? 'verificado' : 'não verificado'}
          </span>
        </section>

        <section className="card mt-3 space-y-2.5 p-3">
          <p className="text-[12px] font-semibold">Dados do perfil</p>
          <label className="block">
            <span className="label mb-1 block">Nome / fazenda</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className="field" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Tipo</span>
              <select
                value={type}
                onChange={(event) => setType(event.target.value as ProfileType)}
                className="field"
              >
                {TYPES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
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
          </div>
          <div className="grid grid-cols-2 gap-2">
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
            <label className="block">
              <span className="label mb-1 block">Cidade</span>
              <input
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="field"
              />
            </label>
          </div>
          <label className="block">
            <span className="label mb-1 block">Fazenda / Estância (opcional)</span>
            <input
              value={farm}
              onChange={(event) => setFarm(event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label mb-1 block">WhatsApp</span>
            <input
              value={whatsapp}
              onChange={(event) => setWhatsapp(event.target.value)}
              className="field"
              inputMode="tel"
            />
          </label>
          <label className="block">
            <span className="label mb-1 block">Bio</span>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={2}
              className="field resize-none"
            />
          </label>
          <button type="button" onClick={save} className="btn-primary w-full text-[12px]">
            Salvar perfil
          </button>
        </section>

        <section id="anuncios" className="card mt-3 p-3">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold">Meus anúncios</p>
            <Link to="/anunciar" className="text-[10px] underline-offset-2 hover:underline">
              + novo anúncio
            </Link>
          </div>
          <ul className="mt-2 space-y-2">
            {myLots.map((lot) => (
              <li key={lot.id} className="rounded-xl border border-line p-2">
                <div className="flex items-center gap-2">
                  <img
                    src={lot.media_urls[0]}
                    alt=""
                    className="h-10 w-12 rounded-lg object-cover"
                  />
                  <Link to={`/lote/${lot.id}`} className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold">{lot.title}</span>
                    <span className="block text-[9px] text-muted">
                      {formatMoney(lot.price, lot.currency)} • {lot.quantity} cab. •{' '}
                      {lot.is_active ? 'ativo' : 'inativo'}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setLotActive(lot.id, !lot.is_active);
                      toast.show(lot.is_active ? 'Anúncio pausado.' : 'Anúncio reativado.');
                    }}
                    className="rounded-lg border border-line px-2 py-1 text-[9px]"
                  >
                    {lot.is_active ? 'Pausar' : 'Ativar'}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-line pt-1.5">
                  <span className="text-[9px] text-faint">
                    {lot.is_featured ? 'Selo DESTAQUE ativo no feed' : 'Anúncio sem destaque'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutLotId(lot.id);
                      setCheckoutPlan(
                        PRICING_PLANS.find((plan) => plan.id === 'destaque_lote') ?? null,
                      );
                    }}
                    className="rounded-lg border border-line-strong px-2 py-1 text-[9px] font-semibold"
                  >
                    {lot.is_featured ? 'Renovar +15d' : 'Destacar 15d'}
                  </button>
                </div>
              </li>
            ))}
            {myLots.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line p-4 text-center text-[10.5px] text-muted">
                Você ainda não publicou lotes. Anuncie grátis de 1 a 1000+ cabeças.
              </li>
            ) : null}
          </ul>
        </section>

        <section className="card mt-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold">Destaque e assinatura</p>
              <p className="mt-0.5 text-[9.5px] text-muted">Para fazendas, leiloeiras e confinamentos.</p>
            </div>
            <Link to="/comercial" className="text-[9.5px] underline underline-offset-2">
              Mídia kit
            </Link>
          </div>
          <BoostPlans className="mt-2" />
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
      <PixCheckoutSheet
        open={Boolean(checkoutPlan)}
        onClose={() => {
          setCheckoutPlan(null);
          setCheckoutLotId(undefined);
        }}
        plan={checkoutPlan}
        lotId={checkoutLotId}
      />
    </>
  );
}
