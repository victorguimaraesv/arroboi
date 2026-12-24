import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';
import { useNow } from '../hooks/useNow';
import { Avatar } from '../components/PriceSparkline';
import { ImageLightbox } from '../components/ImageLightbox';
import { MediaImage } from '../components/MediaImage';
import { useToast } from '../components/Toast';
import {
  markConversationRead,
  reportConversation,
  sendMessage,
  toggleBlockConversation,
  trackLead,
} from '../lib/actions';
import { timeAgo } from '../lib/format';
import { lotCover } from '../lib/media';
import { compressImage, MAX_LOT_PHOTO_BYTES, uploadMessageImage } from '../lib/storage';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  ImageIcon,
  LockIcon,
  SendIcon,
  XIcon,
} from '../components/Icons';

const QUICK_REPLIES = [
  'Tem vídeo atualizado?',
  'Qual o valor do frete?',
  'Aceita troca / prazo?',
  'Passar WhatsApp',
];

export default function Messages() {
  const { id } = useParams();
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const now = useNow();
  const [body, setBody] = useState('');
  /** Foto escolhida: já comprimida no aparelho, aguardando o envio. */
  const [pendingImage, setPendingImage] = useState<{ blob: Blob; previewUrl: string } | null>(null);
  const [sendingImage, setSendingImage] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  const conversation = id ? state.conversations.find((item) => item.id === id) : undefined;
  const messages = conversation ? state.messages[conversation.id] ?? [] : [];
  const lot = conversation
    ? state.lots.find((item) => item.id === conversation.lot_id)
    : undefined;

  // A URL de prévia é local (object URL): libera quando a foto sai da tela.
  useEffect(() => {
    if (!pendingImage) return;
    const previewUrl = pendingImage.previewUrl;
    return () => URL.revokeObjectURL(previewUrl);
  }, [pendingImage]);

  useEffect(() => {
    if (conversation) markConversationRead(conversation.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.id, messages.length]);

  useEffect(() => {
    if (id) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [id, messages.length]);

  /** Comprime a foto no cliente antes do upload e mostra a prévia. */
  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > MAX_LOT_PHOTO_BYTES) {
      toast.show('Escolha uma imagem JPG/PNG/WebP de até 8 MB.');
      return;
    }
    try {
      const compressed = await compressImage(file, 1280);
      setPendingImage({ blob: compressed, previewUrl: URL.createObjectURL(compressed) });
    } catch {
      toast.show('Não foi possível processar a imagem.');
    }
  };

  /** Envia a foto da prévia para o Storage e cria a mensagem com mídia. */
  const sendImage = async (conversationId: string) => {
    if (!pendingImage || sendingImage) return;
    setSendingImage(true);
    try {
      const named = new File([pendingImage.blob], 'foto.jpg', {
        type: pendingImage.blob.type || 'image/jpeg',
      });
      const url = await uploadMessageImage(named);
      sendMessage(conversationId, '', 'text', true, { url, type: 'image' });
      trackLead('chat_started', { lotId: conversation?.lot_id ?? null });
      setPendingImage(null);
    } catch {
      toast.show('Não foi possível enviar a foto.');
    } finally {
      setSendingImage(false);
    }
  };

  if (!id) {
    return (
      <>
        <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-4 py-3 backdrop-blur">
          <h1 className="text-[15px] font-semibold">Mensagens</h1>
          <span className="ml-auto text-[10px] text-faint">conversas diretas e por lote</span>
        </header>
        <main className="scroll-area px-4">
          <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
            Conversas por lote e diretas entre perfis. Negociação, documentação e pagamento são
            fechados direto com o vendedor ou a leiloeira.
          </p>
          <ul className="mt-3 space-y-2">
            {state.conversations.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/mensagens/${item.id}`}
                  className="flex items-center gap-2.5 rounded-xl border border-line bg-surface p-2.5"
                >
                  <Avatar
                    name={item.participant_name}
                    country={item.participant_country}
                    size={38}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[12px] font-semibold">{item.participant_name}</p>
                      <span className="rounded border border-line px-1 text-[8px] text-muted">
                        {item.participant_country}
                      </span>
                      <span className="ml-auto shrink-0 text-[9px] text-faint">
                        {timeAgo(item.last_message_at, now)}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-muted">{item.lot_title}</p>
                    <p className="mt-0.5 truncate text-[10.5px]">{item.last_message}</p>
                  </div>
                  {item.unread ? (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-invert px-1 text-[8.5px] font-bold text-ink-invert">
                      {item.unread}
                    </span>
                  ) : (
                    <ChevronRightIcon size={13} className="text-faint" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {state.conversations.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-line-strong p-6 text-center">
              <p className="text-[12px] font-semibold">Nenhuma conversa ainda</p>
              <p className="mt-1 text-[10.5px] text-muted">
                Abra um lote e toque em “Chat no App” para começar.
              </p>
            </div>
          ) : null}
        </main>
      </>
    );
  }

  if (!conversation) {
    return (
      <>
        <header className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2.5">
          <button type="button" onClick={() => navigate('/mensagens')} aria-label="Voltar">
            <ChevronLeftIcon size={18} />
          </button>
          <p className="text-[12.5px] font-semibold">Conversa não encontrada</p>
        </header>
        <main className="scroll-area px-4">
          <p className="mt-6 text-center text-[11.5px] text-muted">
            Volte para a lista de mensagens.
          </p>
        </main>
      </>
    );
  }

  const send = (text: string) => {
    if (!text.trim()) return;
    sendMessage(conversation.id, text, 'text');
    trackLead('chat_started', { lotId: conversation.lot_id });
    setBody('');
  };

  return (
    <>
      <header className="z-20 flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate('/mensagens')}
          aria-label="Voltar"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={15} />
        </button>
        <Avatar
          name={conversation.participant_name}
          country={conversation.participant_country}
          size={30}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold">{conversation.participant_name}</p>
          <p className="truncate text-[9px] text-muted">{conversation.lot_title}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            toggleBlockConversation(conversation.id);
            toast.show(conversation.blocked ? 'Conversa desbloqueada.' : 'Conversa bloqueada.');
          }}
          className="rounded-full border border-line p-1.5 text-muted"
          aria-label={conversation.blocked ? 'Desbloquear conversa' : 'Bloquear conversa'}
        >
          <LockIcon size={13} />
        </button>
        <button
          type="button"
          onClick={() => {
            reportConversation(conversation.id);
            toast.show('Conversa denunciada e bloqueada.');
          }}
          className="rounded-full border border-line p-1.5 text-muted"
          aria-label="Denunciar conversa"
        >
          <FlagIcon size={13} />
        </button>
      </header>

      <main className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {lot ? (
          <Link
            to={`/lote/${lot.id}`}
            className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2"
          >
            <MediaImage
              src={lotCover(lot)}
              alt=""
              loading="lazy"
              className="h-10 w-12 rounded-lg object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10.5px] font-semibold">{lot.title}</span>
              <span className="block text-[9px] text-muted">
                {lot.city}/{lot.state} • {lot.quantity} cab.
              </span>
            </span>
            <ChevronRightIcon size={13} className="text-faint" />
          </Link>
        ) : (
          <Link
            to={`/perfil/${conversation.participant_id}`}
            className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2"
          >
            <Avatar
              name={conversation.participant_name}
              country={conversation.participant_country}
              size={30}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10.5px] font-semibold">
                {conversation.participant_name}
              </span>
              <span className="block text-[9px] text-muted">
                Conversa direta entre perfis • ver perfil
              </span>
            </span>
            <ChevronRightIcon size={13} className="text-faint" />
          </Link>
        )}

        <div className="rounded-lg border border-line px-2 py-1.5 text-center text-[9px] text-faint">
          Negociação direta com o vendedor. Não compartilhe pagamentos por aqui.
        </div>

        {messages.map((message) => {
          const own = message.sender_id === state.me.id;
          return (
            <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[84%] rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed ${
                  own
                    ? 'rounded-br-md bg-invert text-ink-invert'
                    : 'rounded-bl-md border border-line bg-surface'
                }`}
              >
                {!own ? (
                  <p className="mb-0.5 text-[9px] font-semibold opacity-70">{message.sender_name}</p>
                ) : null}
                {message.media_url ? (
                  <button
                    type="button"
                    onClick={() => setLightbox(message.media_url ?? null)}
                    aria-label="Ampliar foto"
                    className="mb-1 block overflow-hidden rounded-xl border border-white/10"
                  >
                    <MediaImage
                      src={message.media_url}
                      alt="Foto enviada na conversa"
                      loading="lazy"
                      className="max-h-48 w-[200px] object-cover"
                    />
                  </button>
                ) : null}
                {message.body ? <p>{message.body}</p> : null}
                <p className={`mt-1 text-[8.5px] ${own ? 'opacity-60' : 'text-faint'}`}>
                  {timeAgo(message.created_at, now)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </main>
      <ImageLightbox src={lightbox} onClose={() => setLightbox(null)} />

      <div className="shrink-0 border-t border-line bg-app px-3 pb-2 pt-2">
        <div className="mb-1.5 flex gap-1 overflow-x-auto no-scrollbar">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={conversation.blocked}
              onClick={() => send(reply)}
              className="chip text-[10px]"
            >
              {reply}
            </button>
          ))}
        </div>

        {pendingImage ? (
          <div className="mb-1.5 flex items-center gap-2 rounded-xl border border-line p-1.5">
            <img
              src={pendingImage.previewUrl}
              alt="Prévia da foto"
              className="h-14 w-14 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-semibold">Foto pronta para enviar</p>
              <p className="text-[9px] leading-relaxed text-muted">
                Comprimida no aparelho antes do envio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              disabled={sendingImage}
              aria-label="Remover foto"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted disabled:opacity-40"
            >
              <XIcon size={13} />
            </button>
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (pendingImage) {
              void sendImage(conversation.id);
              if (body.trim()) send(body);
              return;
            }
            send(body);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => imageInput.current?.click()}
            disabled={conversation.blocked || sendingImage}
            className="btn-secondary h-10 w-10 shrink-0 p-0 disabled:opacity-40"
            aria-label="Anexar foto"
            title="Anexar foto"
          >
            <ImageIcon size={16} />
          </button>
          <input
            ref={imageInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void pickImage(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={conversation.blocked ? 'Conversa bloqueada' : 'Escreva uma mensagem'}
            disabled={conversation.blocked}
            className="field flex-1 text-[12px]"
          />
          <button
            type="submit"
            disabled={
              conversation.blocked || sendingImage || (!body.trim() && !pendingImage)
            }
            className="btn-primary h-10 w-10 shrink-0 p-0 disabled:opacity-40"
            aria-label={pendingImage && !body.trim() ? 'Enviar foto' : 'Enviar mensagem'}
          >
            <SendIcon size={16} />
          </button>
        </form>
      </div>
    </>
  );
}
