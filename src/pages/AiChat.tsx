import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Header } from '../components/Header';
import { AiBullIcon } from '../components/Brand';
import { MediaImage } from '../components/MediaImage';
import { LocationSheet } from '../components/LocationSheet';
import { useAppState } from '../hooks/useAppState';
import { useSpeech } from '../hooks/useSpeech';
import { useToast } from '../components/Toast';
import { AI_EXAMPLE_PROMPT, askArroboi, type AiTurn } from '../lib/ai';
import { NEWS, NEWS_THEME_LABEL } from '../data/news';
import { setAiTurns, trackLead } from '../lib/actions';
import { locationSummary, lotDistanceKm } from '../lib/geo';
import { formatMoney } from '../lib/format';
import { MapPinIcon, MicIcon, SendIcon } from '../components/Icons';
import { lotCover } from '../lib/media';

const SUGGESTIONS = [
  { label: 'Bezerros até 150 km', prompt: AI_EXAMPLE_PROMPT },
  { label: 'Novillos no PY', prompt: 'Mostre novillos no Paraguai até 400 km com frete' },
  { label: 'Média boi gordo MS', prompt: 'Preço médio de boi gordo em MS' },
  { label: 'Frete até PJC', prompt: 'Frete de Campo Grande até Pedro Juan Caballero' },
  { label: 'Notícias da pecuária', prompt: 'Quais são as notícias da pecuária?' },
];

const QUICK_REPLIES = [
  {
    label: 'Cria, recria ou engorda?',
    prompt:
      'Com o lote aberto e minha praça, compare cria, recria, engorda e confinamento considerando caixa, prazo e área/pasto ou cocho.',
  },
  {
    label: 'Perguntas pro vendedor',
    prompt: 'Quais perguntas objetivas devo fazer ao vendedor deste lote antes de fechar?',
  },
  {
    label: 'Riscos do lote',
    prompt:
      'Quais são os riscos deste lote? Separe sanidade/documentação, peso/idade, frete e liquidez.',
  },
  {
    label: 'Leilão vs. venda direta',
    prompt:
      'Compare este lote em leilão vs. venda direta, com prós, contras e o que confirmar.',
  },
];

const uid = () => `turn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export default function AiChat() {
  const state = useAppState();
  const toast = useToast();
  const [params] = useSearchParams();
  const [locationOpen, setLocationOpen] = useState(false);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);
  const sendRef = useRef<(text: string) => void>(() => undefined);

  const turns = state.aiTurns;
  const micRequested = params.get('mic') === '1';
  const lotParam = params.get('lot');
  const focusLot = useMemo(
    () => (lotParam ? state.lots.find((lot) => lot.id === lotParam) : undefined),
    [lotParam, state.lots],
  );

  useEffect(() => {
    if (focusLot) {
      setInput(
        `Analise o lote "${focusLot.title}" (${focusLot.city}/${focusLot.state}): preço, frete, riscos e se faz sentido para recria ou engorda.`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusLot?.id]);

  const send = useCallback(
    async (raw: string) => {
      const question = raw.trim();
      if (!question || pendingRef.current) return;
      pendingRef.current = true;
      setPending(true);
      setInput('');
      const userTurn: AiTurn = {
        id: uid(),
        role: 'user',
        text: question,
        created_at: new Date().toISOString(),
      };
      const history = [...state.aiTurns];
      setAiTurns([...history, userTurn]);

      try {
        const answer = await askArroboi({
          question,
          location: state.location,
          lots: state.lots,
          priceHistory: state.priceHistory,
          history,
          news: NEWS,
          focusLot,
        });
        const assistantTurn: AiTurn = {
          id: uid(),
          role: 'assistant',
          text: answer.text,
          toolCalls: answer.toolCalls,
          lots: answer.lots.length ? answer.lots : undefined,
          news: answer.news?.length ? answer.news : undefined,
          source: answer.source,
          created_at: new Date().toISOString(),
        };
        setAiTurns([...history, userTurn, assistantTurn]);
        trackLead('ai_consult', {});
      } catch {
        toast.show('Não consegui responder agora. Tente novamente.');
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    },
    [state.aiTurns, state.location, state.lots, state.priceHistory, toast, focusLot],
  );

  useEffect(() => {
    sendRef.current = (text: string) => {
      void send(text);
    };
  }, [send]);

  const speech = useSpeech((text) => sendRef.current(text));

  useEffect(() => {
    if (!micRequested) return undefined;
    const timer = window.setTimeout(() => speech.start(), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micRequested]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns.length, pending]);

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)}>
        <div className="mt-2.5 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2">
            <AiBullIcon size={17} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold leading-tight">Assistente Arroboi IA</p>
            <p className="flex items-center gap-1 text-[9.5px] text-muted">
              <MapPinIcon size={10} />
              {locationSummary(state.location)}
            </p>
          </div>
          <span className="ml-auto rounded-full border border-line px-2 py-1 text-[9px] text-muted">
            dados do feed
          </span>
        </div>
      </Header>

      <main className="flex-1 space-y-3 overflow-y-auto px-4 pb-3 pt-3">
        {focusLot ? (
          <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[10.5px] text-muted">
            <span className="font-semibold text-ink">Lote aberto:</span> {focusLot.title} •{' '}
            {focusLot.city}/{focusLot.state} • {focusLot.quantity} cab.
          </div>
        ) : null}

        {turns.length === 0 ? (
          <div className="card p-3">
            <div className="flex items-center gap-2">
              <AiBullIcon size={18} />
              <p className="text-[12.5px] font-semibold">Pergunte em texto ou áudio</p>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Sou seu parceiro de decisão em pecuária BR/PY: cruzo objetivo, caixa, prazo, área ou
              cocho, moeda e os lotes do feed para comparar cria, recria, engorda, confinamento e PO.
            </p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-faint">
              Sempre que um valor for estimativa ou referência do anúncio, eu aviso. Não fecho
              negócio, não intermedio pagamento/escrow e não emito GTA/SENACSA.
            </p>
          </div>
        ) : null}

        {turns.map((turn) => (
          <div key={turn.id} className={turn.role === 'user' ? 'flex justify-end' : ''}>
            {turn.role === 'user' ? (
              <p className="max-w-[86%] rounded-2xl rounded-br-md bg-invert px-3 py-2 text-[11.5px] leading-relaxed text-ink-invert">
                {turn.text}
              </p>
            ) : (
              <div className="space-y-2">
                <div className="rounded-2xl rounded-bl-md border border-line bg-surface px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <AiBullIcon size={14} />
                    <span className="text-[10px] font-semibold">Assistente Arroboi IA</span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-[11.5px] leading-relaxed text-ink">
                    {turn.text}
                  </p>
                </div>

                {turn.toolCalls?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {turn.toolCalls.map((call, index) => (
                      <span
                        key={`${turn.id}-${call.name}-${index}`}
                        className="rounded border border-line px-1.5 py-0.5 font-mono text-[8.5px] text-muted"
                        title={JSON.stringify(call.args)}
                      >
                        {call.name}: {call.summary}
                      </span>
                    ))}
                  </div>
                ) : null}

                {turn.news?.length ? (
                  <div className="space-y-1.5">
                    {turn.news.map((item) => (
                      <Link
                        key={item.id}
                        to={`/noticias?tema=${item.theme}`}
                        className="block rounded-xl border border-line bg-surface p-2"
                      >
                        <span className="flex items-center gap-1.5 text-[8.5px] text-faint">
                          <span className="rounded border border-line px-1 py-0.5 uppercase tracking-wide">
                            {NEWS_THEME_LABEL[item.theme]}
                          </span>
                          <span>{item.source_name}</span>
                        </span>
                        <span className="mt-1 block text-[10.5px] font-semibold leading-snug">
                          {item.title}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[9.5px] leading-relaxed text-muted">
                          {item.summary}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}

                {turn.lots?.length ? (
                  <div className="space-y-1.5">
                    {turn.lots.map((lot) => (
                      <Link
                        key={lot.id}
                        to={`/lote/${lot.id}`}
                        className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2"
                      >
                        <MediaImage
                          src={lotCover(lot)}
                          alt=""
                          loading="lazy"
                          className="h-11 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-semibold">
                            {lot.title}
                          </span>
                          <span className="block text-[9.5px] text-muted">
                            {lot.city}/{lot.state} • {lotDistanceKm(lot, state.location)} km
                          </span>
                        </span>
                        <span className="shrink-0 text-[10.5px] font-semibold">
                          {formatMoney(lot.price, lot.currency)}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ))}

        {pending ? (
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2 text-[10.5px] text-muted">
            <span className="flex items-end gap-[2px]">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className="h-2 w-[2px] origin-bottom animate-wave rounded-full bg-ink"
                  style={{ animationDelay: `${index * 140}ms` }}
                />
              ))}
            </span>
            Consultando lotes e ferramentas…
          </div>
        ) : null}

        <div ref={bottomRef} />
      </main>

      <div className="min-w-0 shrink-0 border-t border-line bg-app px-3 pb-2 pt-2">
        <div className="mb-1.5 flex w-full gap-1 overflow-x-auto no-scrollbar">
          {focusLot ? (
            <span className="flex shrink-0 items-center px-1 text-[9px] uppercase tracking-wide text-faint">
              Perguntas rápidas
            </span>
          ) : null}
          {(focusLot ? QUICK_REPLIES : SUGGESTIONS).map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              onClick={() => void send(suggestion.prompt)}
              disabled={pending}
              className="chip text-[10px]"
            >
              {suggestion.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
          className="flex w-full min-w-0 items-end gap-2"
        >
          <textarea
            value={speech.listening && speech.interim ? speech.interim : input}
            onChange={(event) => setInput(event.target.value)}
            rows={1}
            placeholder={speech.listening ? 'Ouvindo…' : 'Pergunte por texto ou áudio'}
            className="field max-h-24 min-h-[40px] flex-1 resize-none py-2.5 text-[12px]"
          />
          <button
            type="button"
            onClick={() => (speech.listening ? speech.stop() : speech.start())}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
              speech.listening ? 'border-transparent bg-invert text-ink-invert' : 'border-line'
            }`}
            aria-label={speech.listening ? 'Parar ditado' : 'Perguntar por voz'}
          >
            <MicIcon size={16} />
          </button>
          <button
            type="submit"
            disabled={pending || !input.trim()}
            className="btn-primary h-10 w-10 shrink-0 p-0 disabled:opacity-40"
            aria-label="Enviar pergunta"
          >
            <SendIcon size={16} />
          </button>
        </form>
        <p className="mt-1 text-center text-[8.5px] text-faint">
          Estimativas e referências do anúncio não são garantia de preço. O Arroboi não intermedeia
          pagamento/escrow nem emite GTA/laudos (BR) ou guias/SENACSA (PY).
        </p>
        {speech.error ? (
          <p className="mt-1 text-center text-[9px] text-muted">{speech.error}</p>
        ) : null}
      </div>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}
