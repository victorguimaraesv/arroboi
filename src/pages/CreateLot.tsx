import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { CountryCode, LotCategory } from '../types';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import { MediaImage } from '../components/MediaImage';
import { createLot, createPost, updateLot, updatePost } from '../lib/actions';
import { fileToDataUrl, MAX_LOT_PHOTO_BYTES, uploadLotPhoto } from '../lib/storage';
import { PLACES, statesFor } from '../lib/geo';
import { CATEGORY_OPTIONS, REPRODUCTIVE_STATUS_LABEL, SEMEN_TYPE_LABEL } from '../data/categories';
import { isValidWhatsApp, normalizeWhatsApp } from '../lib/whatsapp';
import { highlightWhatsAppUrl } from '../lib/commercial';
import { CheckIcon, TagIcon } from '../components/Icons';

const CATEGORIES = CATEGORY_OPTIONS;
const BREEDS = ['Nelore', 'Girolando', 'Gir', 'Brangus', 'Braford', 'Brahman', 'Anelorado', 'Cruzado'];

type Kind = 'venda' | 'leilao' | 'aviso';

const KIND_META: Record<Kind, { label: string; hint: string }> = {
  venda: { label: 'Venda de gado', hint: 'Lote, genética ou leite para venda direta' },
  leilao: { label: 'Leilão', hint: 'Evento com data, leiloeira e transmissão' },
  aviso: { label: 'Comunicado', hint: 'Aviso, bastidor ou convite do vendedor' },
};

function localInputValue(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CreateLot() {
  const state = useAppState();
  const toast = useToast();
  const [params] = useSearchParams();
  const kind = (['venda', 'leilao', 'aviso'].includes(params.get('kind') ?? '')
    ? params.get('kind')
    : 'venda') as Kind;
  const editLotId = kind === 'aviso' ? null : params.get('edit');
  const editPostId = kind === 'aviso' ? params.get('edit') : null;

  const [locationOpen, setLocationOpen] = useState(false);
  const [published, setPublished] = useState<{ id: string; kind: Kind } | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<LotCategory>('desmama');
  const [breed, setBreed] = useState('Nelore');
  const [sex, setSex] = useState<'macho' | 'femea' | 'misto'>('misto');
  const [quantity, setQuantity] = useState(120);
  const [weight, setWeight] = useState(198);
  const [age, setAge] = useState(9);
  const [price, setPrice] = useState(2450);
  const [priceOnRequest, setPriceOnRequest] = useState(false);
  const [currency, setCurrency] = useState<'BRL' | 'USD' | 'PYG'>('BRL');
  const [priceUnit, setPriceUnit] = useState<'cabeca' | 'arroba' | 'dose' | 'partida'>('cabeca');
  const [country, setCountry] = useState<CountryCode>(state.me.country_code);
  const [uf, setUf] = useState(state.me.state || 'MS');
  const [city, setCity] = useState(state.me.city || 'Campo Grande');
  const [farm, setFarm] = useState(state.me.farm_name ?? '');
  const [whatsapp, setWhatsapp] = useState(state.me.whatsapp ?? '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [healthNotes, setHealthNotes] = useState('GTA emitida, exames negativos, vacinação em dia.');
  const [error, setError] = useState<string | null>(null);
  const [registration, setRegistration] = useState('');
  const [reproductiveStatus, setReproductiveStatus] = useState<'vazia' | 'prenhe' | 'parida'>('vazia');
  const [dgNote, setDgNote] = useState('');
  const [semenBull, setSemenBull] = useState('');
  const [semenType, setSemenType] = useState<'convencional' | 'sexado'>('convencional');
  const [semenShipping, setSemenShipping] = useState(true);

  const [auctionHouse, setAuctionHouse] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [eventAt, setEventAt] = useState(
    localInputValue(new Date(Date.now() + 3 * 86400000).toISOString()),
  );
  const [liveUrl, setLiveUrl] = useState('');
  const [auctionStatus, setAuctionStatus] = useState<'live' | 'upcoming' | 'closed'>('upcoming');

  const [noticeBody, setNoticeBody] = useState('');
  const [pinned, setPinned] = useState(false);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const existingLot = useMemo(
    () => (editLotId ? state.lots.find((lot) => lot.id === editLotId) : undefined),
    [editLotId, state.lots],
  );
  const existingPost = useMemo(
    () => (editPostId ? state.posts.find((post) => post.id === editPostId) : undefined),
    [editPostId, state.posts],
  );

  useEffect(() => {
    if (!existingLot) return;
    setTitle(existingLot.title);
    setDescription(existingLot.description);
    setCategory(existingLot.category);
    setBreed(existingLot.breed);
    setSex(existingLot.sex);
    setQuantity(existingLot.quantity);
    setWeight(existingLot.avg_weight_kg);
    setAge(existingLot.age_months);
    setPrice(existingLot.price);
    setPriceOnRequest(Boolean(existingLot.price_on_request));
    setCurrency(existingLot.currency);
    setPriceUnit(existingLot.price_unit);
    setCountry(existingLot.country_code);
    setUf(existingLot.state);
    setCity(existingLot.city);
    setFarm(existingLot.farm_name ?? '');
    setWhatsapp(existingLot.whatsapp ?? '');
    setHealthNotes(existingLot.health_notes);
    setRegistration(existingLot.registration ?? '');
    setReproductiveStatus(existingLot.reproductive_status ?? 'vazia');
    setDgNote(existingLot.dg_note ?? '');
    setSemenBull(existingLot.semen_bull ?? '');
    setSemenType(existingLot.semen_type ?? 'convencional');
    setSemenShipping(existingLot.semen_shipping ?? true);
    setAuctionHouse(existingLot.auction_house ?? '');
    setLotNumber(existingLot.lot_number ?? '');
    setEventAt(localInputValue(existingLot.event_at));
    setLiveUrl(existingLot.live_url ?? '');
    setAuctionStatus(existingLot.auction_status ?? 'upcoming');
    setPhotoPreview(existingLot.media_urls[0] ?? null);
  }, [existingLot]);

  useEffect(() => {
    if (!existingPost) return;
    setTitle(existingPost.title);
    setNoticeBody(existingPost.body);
    setPhotoPreview(existingPost.media_urls[0] ?? null);
    setCountry(existingPost.country_code);
    setUf(existingPost.state);
    setCity(existingPost.city);
    setWhatsapp(existingPost.author_whatsapp ?? '');
    setPinned(existingPost.pinned);
  }, [existingPost]);

  const acceptPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Escolha um arquivo de imagem (JPG, PNG, WebP).');
      return;
    }
    if (file.size > MAX_LOT_PHOTO_BYTES) {
      setError('A foto deve ter no máximo 8 MB.');
      return;
    }
    setError(null);
    setPhotoFile(file);
    setPhotoPreview(await fileToDataUrl(file));
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (cameraRef.current) cameraRef.current.value = '';
    if (galleryRef.current) galleryRef.current.value = '';
  };

  const isSemen = category === 'semen';
  const isMatriz = category === 'matriz';
  const isTouro = category === 'touro' || category === 'touro_po';

  useEffect(() => {
    if (kind === 'aviso') return;
    if (category === 'semen') {
      setPriceUnit((current) => (current === 'dose' || current === 'partida' ? current : 'dose'));
      setWeight(1);
      setAge(1);
      setSex('misto');
    } else {
      setPriceUnit((current) => (current === 'dose' || current === 'partida' ? 'cabeca' : current));
    }
  }, [category, kind]);

  const cityOptions = useMemo(
    () => PLACES.filter((place) => place.country === country),
    [country],
  );
  const categoryLabel = CATEGORIES.find((item) => item.key === category)?.label ?? 'Lote';

  const submit = async () => {
    const cleanTitle = title.trim();
    if (kind === 'aviso' ? cleanTitle.length < 6 : cleanTitle.length < 8) {
      setError(
        kind === 'aviso'
          ? 'Dê um título ao comunicado (mínimo 6 caracteres).'
          : 'Dê um título claro com pelo menos 8 caracteres.',
      );
      return;
    }
    if (kind === 'aviso') {
      if (noticeBody.trim().length < 10) {
        setError('Escreva o comunicado (mínimo 10 caracteres).');
        return;
      }
    } else {
      if (!photoPreview && !photoFile) {
        setError('Adicione uma foto real do lote (galeria ou câmera).');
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
      if (!priceOnRequest && (!Number.isFinite(price) || price <= 0)) {
        setError('Informe um preço ou marque “preço a combinar”.');
        return;
      }
      if (kind === 'leilao') {
        if (!auctionHouse.trim()) {
          setError('Informe a leiloeira/organizadora do leilão.');
          return;
        }
        if (!eventAt) {
          setError('Informe a data e a hora do leilão.');
          return;
        }
      }
    }
    if (!uf || city.trim().length < 2) {
      setError('Informe estado/departamento e cidade.');
      return;
    }
    if (whatsapp.trim() && !isValidWhatsApp(whatsapp)) {
      setError('WhatsApp inválido. Use DDI + DDD + número (ex.: 5567998303131).');
      return;
    }
    setError(null);
    setPhotoBusy(true);
    try {
      let mediaUrl = photoPreview ?? '';
      if (photoFile) mediaUrl = await uploadLotPhoto(photoFile);

      if (kind === 'aviso') {
        if (existingPost) {
          updatePost(existingPost.id, {
            title: cleanTitle,
            body: noticeBody.trim(),
            media_urls: mediaUrl ? [mediaUrl] : [],
            country_code: country,
            state: uf,
            city: city.trim(),
            author_whatsapp: normalizeWhatsApp(whatsapp) ?? undefined,
            pinned,
          });
          setPublished({ id: existingPost.id, kind });
        } else {
          const post = createPost({
            title: cleanTitle,
            body: noticeBody.trim(),
            mediaUrl: mediaUrl || undefined,
            countryCode: country,
            state: uf,
            city: city.trim(),
            farmName: farm.trim() || state.me.farm_name,
            whatsapp,
            pinned,
          });
          setPublished({ id: post.id, kind });
        }
        toast.show(existingPost ? 'Comunicado atualizado.' : 'Comunicado publicado no feed.');
        return;
      }

      const payload = {
        title: cleanTitle,
        description: description.trim(),
        category,
        categoryLabel,
        breed,
        sex,
        quantity,
        avgWeightKg: isSemen ? 1 : weight,
        ageMonths: isSemen ? 1 : age,
        price: priceOnRequest ? 0 : price,
        priceOnRequest,
        currency,
        priceUnit,
        countryCode: country,
        state: uf,
        city: city.trim(),
        farmName: farm.trim(),
        whatsapp,
        sourceType: kind === 'leilao' ? ('leilao' as const) : ('venda_direta' as const),
        mediaUrl,
        healthNotes,
        geneticType: isTouro ? ('touro' as const) : isMatriz ? ('matriz' as const) : isSemen ? ('semen' as const) : undefined,
        registration: isTouro ? registration.trim() || undefined : undefined,
        reproductiveStatus: isMatriz ? reproductiveStatus : undefined,
        dgNote: isMatriz ? dgNote.trim() || undefined : undefined,
        semenBull: isSemen ? semenBull.trim() : undefined,
        semenType: isSemen ? semenType : undefined,
        semenDoses: isSemen ? quantity : undefined,
        semenShipping: isSemen ? semenShipping : undefined,
        auctionHouse: kind === 'leilao' ? auctionHouse.trim() : undefined,
        lotNumber: kind === 'leilao' ? lotNumber.trim() || undefined : undefined,
        auctionStatus: kind === 'leilao' ? auctionStatus : undefined,
        eventAt: kind === 'leilao' && eventAt ? new Date(eventAt).toISOString() : null,
        liveUrl: kind === 'leilao' ? liveUrl.trim() || undefined : undefined,
      };

      if (existingLot) {
        updateLot(existingLot.id, {
          ...payload,
          price_on_request: priceOnRequest,
          price: priceOnRequest ? 0 : price,
          media_urls: mediaUrl ? [mediaUrl] : existingLot.media_urls,
          auction_status: kind === 'leilao' ? auctionStatus : undefined,
          event_at: kind === 'leilao' && eventAt ? new Date(eventAt).toISOString() : null,
        });
        setPublished({ id: existingLot.id, kind });
        toast.show('Anúncio atualizado. Feed sincronizado.');
      } else {
        const lot = createLot(payload);
        setPublished({ id: lot.id, kind });
        toast.show(
          kind === 'leilao'
            ? 'Leilão publicado no feed. Grátis.'
            : 'Venda publicada no feed. Grátis, sem comissão.',
        );
      }
    } catch {
      setError('Não foi possível processar a foto. Tente outra imagem.');
    } finally {
      setPhotoBusy(false);
    }
  };

  if (published) {
    const isNotice = published.kind === 'aviso';
    return (
      <>
        <Header onOpenLocation={() => setLocationOpen(true)}>
          <p className="mt-2 text-[11px] text-muted">
            {isNotice ? 'Comunicado no feed' : 'Publicação no feed'}
          </p>
        </Header>
        <main className="scroll-area px-4">
          <div className="card mt-4 p-4 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line-strong">
              <CheckIcon size={18} />
            </span>
            <h1 className="mt-2 text-[15px] font-semibold">
              {isNotice ? 'Comunicado publicado' : 'Seu anúncio está no ar'}
            </h1>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Publicação gratuita, sem plano e sem comissão. Já aparece no feed e na aba de
              publicações do seu perfil.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to="/" className="btn-primary text-[11px]">
                Ver no feed
              </Link>
              <Link to="/perfil#publicacoes" className="btn-secondary text-[11px]">
                Gerenciar no perfil
              </Link>
            </div>
            <a
              href={highlightWhatsAppUrl({
                intent: 'destaque',
                lot: { id: published.id, title: title.trim() || 'publicação' },
                name: farm.trim() || state.me.name,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary mt-2 flex w-full items-center justify-center gap-1.5 text-[11px]"
            >
              <TagIcon size={13} /> Quero destacar (WhatsApp)
            </a>
            <p className="mt-2 text-[9px] leading-relaxed text-faint">
              Destaque é opcional e combinado direto com a equipe no WhatsApp (67) 99830-3131.
            </p>
            <button
              type="button"
              onClick={() => {
                setPublished(null);
                setTitle('');
                setDescription('');
                setNoticeBody('');
                clearPhoto();
              }}
              className="mt-2 w-full text-[10.5px] text-faint"
            >
              Publicar outra coisa
            </button>
          </div>
        </main>
        <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
      </>
    );
  }

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)}>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-[11px] text-muted">Grátis • BR + PY • publica na hora</p>
          <span className="text-[9.5px] text-faint">{KIND_META[kind].hint}</span>
        </div>
      </Header>

      <main className="scroll-area px-4">
        <div className="mt-3">
          <h1 className="text-[18px] font-bold tracking-tight">
            {existingLot || existingPost ? 'Editar publicação' : 'Publicar no feed'}
          </h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Venda de gado, leilão ou comunicado. Você fala direto com o comprador — o Arroboi não
            cobra comissão nem intermedia pagamento.
          </p>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {(['venda', 'leilao', 'aviso'] as Kind[]).map((option) => (
            <Link
              key={option}
              to={`/publicar?kind=${option}`}
              className={`chip justify-center ${
                kind === option ? 'chip-active' : ''
              }`}
            >
              {KIND_META[option].label}
            </Link>
          ))}
        </div>

        <section className="card mt-3 space-y-2.5 p-3">
          <Field label={kind === 'aviso' ? 'Título do comunicado' : 'Título do anúncio'}>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={
                kind === 'aviso'
                  ? 'Ex.: Pesagem do lote neste sábado'
                  : kind === 'leilao'
                    ? 'Ex.: 120 Bezerros Nelore • Leilão 20h'
                    : 'Ex.: 120 Bezerros Nelore Machos • Desmama'
              }
              className="field"
            />
          </Field>

          {kind === 'aviso' ? (
            <>
              <Field label="Mensagem">
                <textarea
                  value={noticeBody}
                  onChange={(event) => setNoticeBody(event.target.value)}
                  rows={5}
                  maxLength={900}
                  className="field resize-none"
                  placeholder="Conte a atualização: pesagem, data do leilão, retirada, bastidor…"
                />
              </Field>
              <label className="flex items-center gap-2 text-[10.5px] text-muted">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(event) => setPinned(event.target.checked)}
                  className="h-4 w-4 accent-[var(--text)]"
                />
                Fixar no topo do feed
              </label>
            </>
          ) : (
            <>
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
                  <Field label="DG / observação">
                    <input
                      value={dgNote}
                      onChange={(event) => setDgNote(event.target.value)}
                      className="field"
                      placeholder="Ex.: DG 60 dias"
                    />
                  </Field>
                </div>
              ) : null}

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
            </>
          )}
        </section>

        {kind === 'leilao' ? (
          <section className="card mt-3 space-y-2.5 p-3">
            <p className="text-[12px] font-semibold">Dados do leilão</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Leiloeira / organizadora">
                <input
                  value={auctionHouse}
                  onChange={(event) => setAuctionHouse(event.target.value)}
                  className="field"
                  placeholder="Ex.: Programa Leilões"
                />
              </Field>
              <Field label="Número do lote (opcional)">
                <input
                  value={lotNumber}
                  onChange={(event) => setLotNumber(event.target.value)}
                  className="field"
                  placeholder="Ex.: 1402"
                />
              </Field>
            </div>
            <Field label="Data e hora do leilão">
              <input
                type="datetime-local"
                value={eventAt}
                onChange={(event) => setEventAt(event.target.value)}
                className="field"
              />
            </Field>
            <Field label="Status">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { key: 'upcoming', label: 'Próximo' },
                    { key: 'live', label: 'Ao vivo' },
                    { key: 'closed', label: 'Encerrado' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setAuctionStatus(option.key)}
                    className={`rounded-lg border px-2 py-1.5 text-[10.5px] ${
                      auctionStatus === option.key
                        ? 'border-transparent bg-invert font-semibold text-ink-invert'
                        : 'border-line text-muted'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Link da transmissão (opcional)">
              <input
                value={liveUrl}
                onChange={(event) => setLiveUrl(event.target.value)}
                className="field"
                placeholder="https://…"
                inputMode="url"
              />
            </Field>
            <p className="text-[9px] leading-relaxed text-faint">
              Leilões encerrados saem da agenda principal automaticamente e ficam no histórico.
            </p>
          </section>
        ) : null}

        {kind !== 'aviso' ? (
          <section className="card mt-3 space-y-2.5 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold">Preço</p>
              <label className="flex items-center gap-1.5 text-[9.5px] text-muted">
                <input
                  type="checkbox"
                  checked={priceOnRequest}
                  onChange={(event) => setPriceOnRequest(event.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--text)]"
                />
                Preço a combinar
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Valor">
                <input
                  type="number"
                  min={0}
                  value={priceOnRequest ? '' : price}
                  disabled={priceOnRequest}
                  onChange={(event) => setPrice(Number(event.target.value))}
                  className="field disabled:opacity-50"
                  placeholder={priceOnRequest ? 'a combinar' : ''}
                />
              </Field>
              <Field label="Moeda">
                <select
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value as typeof currency)}
                  className="field"
                  disabled={priceOnRequest}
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
                  disabled={priceOnRequest}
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
            <p className="text-[9px] leading-relaxed text-faint">
              Sem preço travado? Marque “preço a combinar” e negocie no chat/WhatsApp.
            </p>
          </section>
        ) : null}

        <section className="card mt-3 space-y-2.5 p-3">
          <Field label={kind === 'aviso' ? 'Imagem (opcional)' : 'Foto (obrigatória)'}>
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void acceptPhoto(event.target.files?.[0])}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => void acceptPhoto(event.target.files?.[0])}
            />
            {photoPreview ? (
              <div className="relative overflow-hidden rounded-xl border border-line">
                <MediaImage
                  src={photoPreview}
                  alt="Prévia da imagem"
                  className="aspect-[4/3] w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="absolute right-2 top-2 rounded-full border border-white/60 bg-black/60 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur"
                >
                  Remover
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line-strong px-3 py-5 text-center">
                <p className="text-[11px] font-semibold">
                  {kind === 'aviso' ? 'Imagem de apoio (opcional)' : 'Adicione uma foto real do lote'}
                </p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-muted">
                  Não usamos foto de estoque. Tire na hora ou escolha da galeria.
                </p>
              </div>
            )}
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="btn-secondary text-[10.5px]"
              >
                Galeria
              </button>
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="btn-secondary text-[10.5px]"
              >
                Câmera
              </button>
            </div>
          </Field>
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
              placeholder="5567998303131"
              inputMode="tel"
            />
            <span className="mt-1 block text-[9px] leading-relaxed text-faint">
              {whatsapp.trim()
                ? isValidWhatsApp(whatsapp)
                  ? 'Número válido: o botão do WhatsApp aponta para wa.me com DDI.'
                  : 'Número inválido: use DDI + DDD + número. Sem número válido, o card usa o chat do app.'
                : 'Opcional. Sem número válido, o card mostra “Chat no app”.'}
            </span>
          </Field>
        </section>

        {kind !== 'aviso' ? (
          <section className="card mt-3 space-y-2.5 p-3">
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
        ) : null}

        {error ? (
          <p className="mt-2 rounded-xl border border-line-strong px-3 py-2 text-[11px] text-ink">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => void submit()}
          disabled={photoBusy}
          className="btn-primary mt-3 w-full py-3 text-[13px] disabled:opacity-60"
        >
          {photoBusy
            ? 'Enviando…'
            : existingLot || existingPost
              ? 'Salvar alterações'
              : 'Publicar grátis no feed'}
        </button>

        <p className="mt-2 px-1 text-[10px] leading-relaxed text-faint">
          Ao publicar, você confirma que as informações são suas e que negociação, documentação
          sanitária (GTA/laudos no BR, guias/SENACSA no PY), pagamento e logística serão tratados
          direto com o comprador. Publicação gratuita, sem plano.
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
