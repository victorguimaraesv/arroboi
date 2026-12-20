import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CountryCode, LotCategory, SourceType } from '../types';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import { MediaImage } from '../components/MediaImage';
import { BoostPlans } from '../components/BoostPlans';
import { createLot } from '../lib/actions';
import { PLACES, statesFor } from '../lib/geo';
import {
  CATEGORY_OPTIONS,
  REPRODUCTIVE_STATUS_LABEL,
  SEMEN_TYPE_LABEL,
} from '../data/categories';
import { CheckIcon } from '../components/Icons';

const CATEGORIES = CATEGORY_OPTIONS;
const BREEDS = ['Nelore', 'Brangus', 'Braford', 'Brahman', 'Anelorado', 'Cruzado'];
const MEDIA = [
  '/media/nelore-bezerros-01.webp',
  '/media/nelore-lote-01.webp',
  '/media/bezerros-01.webp',
  '/media/nelore-vacas-02.webp',
  '/media/nelore-touro-01.webp',
  '/media/touros-brahman-01.webp',
  '/media/confinamento-01.webp',
  '/media/novilhas-angus-01.webp',
];

export default function CreateLot() {
  const state = useAppState();
  const toast = useToast();
  const navigate = useNavigate();
  const [locationOpen, setLocationOpen] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<LotCategory>('desmama');
  const [breed, setBreed] = useState('Nelore');
  const [sex, setSex] = useState<'macho' | 'femea' | 'misto'>('misto');
  const [quantity, setQuantity] = useState(120);
  const [weight, setWeight] = useState(198);
  const [age, setAge] = useState(9);
  const [price, setPrice] = useState(2450);
  const [currency, setCurrency] = useState<'BRL' | 'USD' | 'PYG'>('BRL');
  const [priceUnit, setPriceUnit] = useState<'cabeca' | 'arroba' | 'dose' | 'partida'>('cabeca');
  const [country, setCountry] = useState<CountryCode>(state.me.country_code);
  const [uf, setUf] = useState(state.me.state || 'MS');
  const [city, setCity] = useState(state.me.city || 'Campo Grande');
  const [farm, setFarm] = useState(state.me.farm_name ?? '');
  const [whatsapp, setWhatsapp] = useState(state.me.whatsapp ?? '');
  const [sourceType, setSourceType] = useState<SourceType>('venda_direta');
  const [media, setMedia] = useState(MEDIA[0]);
  const [healthNotes, setHealthNotes] = useState('GTA emitida, exames negativos, vacinação em dia.');
  const [error, setError] = useState<string | null>(null);
  const [registration, setRegistration] = useState('');
  const [reproductiveStatus, setReproductiveStatus] = useState<'vazia' | 'prenhe' | 'parida'>(
    'vazia',
  );
  const [dgNote, setDgNote] = useState('');
  const [semenBull, setSemenBull] = useState('');
  const [semenType, setSemenType] = useState<'convencional' | 'sexado'>('convencional');
  const [semenShipping, setSemenShipping] = useState(true);

  const isSemen = category === 'semen';
  const isMatriz = category === 'matriz';
  const isTouro = category === 'touro' || category === 'touro_po';

  useEffect(() => {
    if (category === 'semen') {
      setPriceUnit((current) => (current === 'dose' || current === 'partida' ? current : 'dose'));
      setWeight(1);
      setAge(1);
      setSex('misto');
    } else {
      setPriceUnit((current) => (current === 'dose' || current === 'partida' ? 'cabeca' : current));
    }
  }, [category]);

  const cityOptions = useMemo(
    () => PLACES.filter((place) => place.country === country),
    [country],
  );
  const categoryLabel = CATEGORIES.find((item) => item.key === category)?.label ?? 'Lote';

  const submit = () => {
    if (title.trim().length < 8) {
      setError('Dê um título claro com pelo menos 8 caracteres.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 1000) {
      setError(
        isSemen
          ? 'Quantidade de doses deve ficar entre 1 e 1000.'
          : 'Quantidade deve ficar entre 1 e 1000 cabeças.',
      );
      return;
    }
    if (!isSemen && (!Number.isFinite(weight) || weight < 80 || weight > 1200)) {
      setError('Peso médio deve ficar entre 80 kg e 1.200 kg.');
      return;
    }
    if (isSemen && !semenBull.trim()) {
      setError('Informe o nome/registro do touro doador do sêmen.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Informe um preço válido.');
      return;
    }
    if (!uf || !city) {
      setError('Informe estado/departamento e cidade.');
      return;
    }
    setError(null);
    const lot = createLot({
      title,
      description,
      category,
      categoryLabel,
      breed,
      sex,
      quantity,
      avgWeightKg: isSemen ? 1 : weight,
      ageMonths: isSemen ? 1 : age,
      price,
      currency,
      priceUnit,
      countryCode: country,
      state: uf,
      city,
      farmName: farm,
      whatsapp,
      sourceType,
      mediaUrl: media,
      healthNotes,
      geneticType: isTouro ? 'touro' : isMatriz ? 'matriz' : isSemen ? 'semen' : undefined,
      registration: isTouro ? registration.trim() || undefined : undefined,
      reproductiveStatus: isMatriz ? reproductiveStatus : undefined,
      dgNote: isMatriz ? dgNote.trim() || undefined : undefined,
      semenBull: isSemen ? semenBull.trim() : undefined,
      semenType: isSemen ? semenType : undefined,
      semenDoses: isSemen ? quantity : undefined,
      semenShipping: isSemen ? semenShipping : undefined,
    });
    setCreatedId(lot.id);
    toast.show('Anúncio publicado. Grátis, sem comissão sobre a venda.');
  };

  if (createdId) {
    return (
      <>
        <Header onOpenLocation={() => setLocationOpen(true)}>
          <p className="mt-2 text-[11px] text-muted">Anúncio publicado</p>
        </Header>
        <main className="scroll-area px-4">
          <div className="card mt-4 p-4 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line-strong">
              <CheckIcon size={18} />
            </span>
            <h1 className="mt-2 text-[15px] font-semibold">Seu lote está no ar</h1>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Publicação gratuita, de 1 a 1000+ cabeças. Curtidas, comentários e chat por lote já
              estão liberados.
            </p>
            <button
              type="button"
              onClick={() => navigate(`/lote/${createdId}`)}
              className="btn-secondary mt-2 w-full text-[12px]"
            >
              Ver meu anúncio
            </button>
            <div className="mt-4 text-left">
              <p className="text-[11px] font-semibold">Destaque seu anúncio</p>
              <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
                Opcional. O selo DESTAQUE sobe o lote no feed; a assinatura é pré-venda e não
                cobra nada dentro do app.
              </p>
              <BoostPlans lotId={createdId} className="mt-2" />
            </div>
            <button
              type="button"
              onClick={() => {
                setCreatedId(null);
                setTitle('');
                setDescription('');
              }}
              className="mt-2 w-full text-[10.5px] text-faint"
            >
              Criar outro anúncio
            </button>
          </div>
          <p className="mt-3 px-1 text-[10px] leading-relaxed text-faint">
            Destaques e anúncios patrocinados são a monetização do Arroboi. O uso do marketplace, do
            chat e do assistente de IA segue gratuito.
          </p>
        </main>
        <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
      </>
    );
  }

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)}>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-[11px] text-muted">Grátis • 1 a 1000+ cabeças • BR + PY</p>
          <span className="text-[9.5px] text-faint">Publicar em 2 min</span>
        </div>
      </Header>

      <main className="scroll-area px-4">
        <div className="mt-3">
          <h1 className="text-[18px] font-bold tracking-tight">Anunciar meu gado</h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Venda direta ou lote para leilão. Você fala direto com o comprador — o Arroboi não
            cobra comissão nem intermedeia pagamento.
          </p>
        </div>

        <section className="card mt-3 space-y-2.5 p-3">
          <Field label="Título do lote">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex.: 120 Bezerros Nelore Machos • Desmama"
              className="field"
            />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Categoria">
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as LotCategory)}
                className="field"
              >
                {CATEGORIES.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Raça">
              <select
                value={breed}
                onChange={(event) => setBreed(event.target.value)}
                className="field"
              >
                {BREEDS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Sexo">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { key: 'macho', label: 'Machos' },
                  { key: 'femea', label: 'Fêmeas' },
                  { key: 'misto', label: 'Misto' },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setSex(option.key)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] ${
                    sex === option.key
                      ? 'border-transparent bg-invert font-semibold text-ink-invert'
                      : 'border-line text-muted'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Field>

          {isTouro ? (
            <Field label="Registro / CEIP (opcional)">
              <input
                value={registration}
                onChange={(event) => setRegistration(event.target.value)}
                className="field"
                placeholder="Ex.: CEIP 12.345 • ABCZ"
              />
            </Field>
          ) : null}

          {isMatriz ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Status reprodutivo">
                <select
                  value={reproductiveStatus}
                  onChange={(event) =>
                    setReproductiveStatus(event.target.value as typeof reproductiveStatus)
                  }
                  className="field"
                >
                  {(['vazia', 'prenhe', 'parida'] as const).map((status) => (
                    <option key={status} value={status}>
                      {REPRODUCTIVE_STATUS_LABEL[status]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="DG / observação (opcional)">
                <input
                  value={dgNote}
                  onChange={(event) => setDgNote(event.target.value)}
                  className="field"
                  placeholder="Ex.: DG 60 dias"
                />
              </Field>
            </div>
          ) : null}

          {isSemen ? (
            <div className="space-y-2">
              <Field label="Touro doador / registro">
                <input
                  value={semenBull}
                  onChange={(event) => setSemenBull(event.target.value)}
                  className="field"
                  placeholder="Ex.: Nelore PO — registro 12345"
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Tipo de sêmen">
                  <select
                    value={semenType}
                    onChange={(event) => setSemenType(event.target.value as typeof semenType)}
                    className="field"
                  >
                    {(['convencional', 'sexado'] as const).map((type) => (
                      <option key={type} value={type}>
                        {SEMEN_TYPE_LABEL[type]}
                      </option>
                    ))}
                  </select>
                </Field>
                <label className="flex items-end gap-2 pb-2 text-[10.5px] text-muted">
                  <input
                    type="checkbox"
                    checked={semenShipping}
                    onChange={(event) => setSemenShipping(event.target.checked)}
                    className="h-4 w-4 accent-[var(--text)]"
                  />
                  Envio em botijão
                </label>
              </div>
            </div>
          ) : null}

          <div className={isSemen ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-3 gap-2'}>
            <Field label={isSemen ? 'Doses' : 'Cabeças'}>
              <input
                type="number"
                min={1}
                max={1000}
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
                className="field"
              />
            </Field>
            {!isSemen ? (
              <>
                <Field label="Peso médio (kg)">
                  <input
                    type="number"
                    min={80}
                    max={1200}
                    value={weight}
                    onChange={(event) => setWeight(Number(event.target.value))}
                    className="field"
                  />
                </Field>
                <Field label="Idade (meses)">
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={age}
                    onChange={(event) => setAge(Number(event.target.value))}
                    className="field"
                  />
                </Field>
              </>
            ) : null}
          </div>

          <p className="text-[9.5px] leading-relaxed text-faint">
            De 1 cabeça (ou 1 dose) a lotes fechados. Touros, matrizes e sêmen podem ser anunciados
            em BRL, PYG ou USD; pagamento e documentação são combinados direto com o comprador.
          </p>

          <div className="grid grid-cols-3 gap-2">
            <Field label="Preço">
              <input
                type="number"
                min={0}
                value={price}
                onChange={(event) => setPrice(Number(event.target.value))}
                className="field"
              />
            </Field>
            <Field label="Moeda">
              <select
                value={currency}
                onChange={(event) => setCurrency(event.target.value as typeof currency)}
                className="field"
              >
                <option value="BRL">BRL (R$)</option>
                <option value="USD">USD (US$)</option>
                <option value="PYG">PYG (₲)</option>
              </select>
            </Field>
            <Field label="Unidade">
              <select
                value={priceUnit}
                onChange={(event) => setPriceUnit(event.target.value as typeof priceUnit)}
                className="field"
              >
                {isSemen ? (
                  <>
                    <option value="dose">por dose</option>
                    <option value="partida">por partida</option>
                  </>
                ) : (
                  <>
                    <option value="cabeca">por cabeça</option>
                    <option value="arroba">por @</option>
                  </>
                )}
              </select>
            </Field>
          </div>
        </section>

        <section className="card mt-3 space-y-2.5 p-3">
          <p className="text-[12px] font-semibold">Localização e contato</p>
          <div className="grid grid-cols-2 gap-2">
            <Field label="País">
              <select
                value={country}
                onChange={(event) => {
                  const value = event.target.value as CountryCode;
                  setCountry(value);
                  setUf(statesFor(value)[0]?.code ?? '');
                  setCity(PLACES.find((place) => place.country === value)?.name ?? '');
                }}
                className="field"
              >
                <option value="BR">Brasil</option>
                <option value="PY">Paraguai</option>
              </select>
            </Field>
            <Field label="Estado / Departamento">
              <select value={uf} onChange={(event) => setUf(event.target.value)} className="field">
                {statesFor(country).map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Cidade">
              <input
                list="arroboi-cities"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="field"
                placeholder="Cidade"
              />
              <datalist id="arroboi-cities">
                {cityOptions.map((place) => (
                  <option key={`${place.country}-${place.name}`} value={place.name}>
                    {place.state}
                  </option>
                ))}
              </datalist>
            </Field>
            <Field label="Fazenda / Estância">
              <input
                value={farm}
                onChange={(event) => setFarm(event.target.value)}
                className="field"
                placeholder="Opcional"
              />
            </Field>
          </div>

          <Field label="WhatsApp (com DDI)">
            <input
              value={whatsapp}
              onChange={(event) => setWhatsapp(event.target.value)}
              className="field"
              placeholder="5567999990000"
              inputMode="tel"
            />
          </Field>

          <Field label="Tipo de oferta">
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'venda_direta', label: 'Venda direta' },
                  { key: 'leilao', label: 'Lote p/ leilão' },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setSourceType(option.key)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] ${
                    sourceType === option.key
                      ? 'border-transparent bg-invert font-semibold text-ink-invert'
                      : 'border-line text-muted'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Field>
        </section>

        <section className="card mt-3 space-y-2.5 p-3">
          <Field label="Foto do lote">
            <div className="grid grid-cols-3 gap-1.5">
              {MEDIA.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setMedia(url)}
                  className={`overflow-hidden rounded-lg border ${
                    media === url ? 'border-ink' : 'border-line'
                  }`}
                  aria-pressed={media === url}
                >
                  <MediaImage
                    src={url}
                    alt="Mídia do lote"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </Field>

          <Field label="Sanidade / documentação">
            <textarea
              value={healthNotes}
              onChange={(event) => setHealthNotes(event.target.value)}
              rows={2}
              className="field resize-none"
              placeholder="GTA, exames, guias/SENACSA..."
            />
          </Field>

          <Field label="Descrição">
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="field resize-none"
              placeholder="Detalhes do lote, pesagem, condições de retirada..."
            />
          </Field>
        </section>

        {error ? (
          <p className="mt-2 rounded-xl border border-line-strong px-3 py-2 text-[11px] text-ink">
            {error}
          </p>
        ) : null}

        <button type="button" onClick={submit} className="btn-primary mt-3 w-full py-3 text-[13px]">
          Publicar grátis
        </button>

        <p className="mt-2 px-1 text-[10px] leading-relaxed text-faint">
          Ao publicar, você confirma que as informações do lote são suas e que a negociação,
          documentação sanitária (GTA/laudos no BR, guias/SENACSA no PY), pagamento e logística
          serão tratados direto com o comprador.
        </p>
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-1 block">{label}</span>
      {children}
    </label>
  );
}
