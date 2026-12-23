import { useMemo, useRef, useState } from 'react';
import type { Lot } from '../types';
import { Sheet } from './Sheet';
import { useAppState } from '../hooks/useAppState';
import {
  addComment,
  commentsFor,
  likeCount,
  reportComment,
  toggleLike,
} from '../lib/actions';
import { countryFlag, timeAgo } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { useToast } from './Toast';
import { FlagIcon, HeartIcon, SendIcon } from './Icons';

const SPAM_WORDS = ['http://', 'https://', 'ganhe dinheiro', 'pix urgente', 'clique aqui'];
const RATE_LIMIT_MS = 12_000;

export function CommentsSheet({ lot, onClose }: { lot: Lot | null; onClose: () => void }) {
  const state = useAppState();
  const toast = useToast();
  const now = useNow();
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const lastSent = useRef(0);

  const comments = useMemo(() => (lot ? commentsFor(lot.id) : []), [lot, state.comments]);

  const submit = async () => {
    if (!lot) return;
    const clean = body.trim();
    if (clean.length < 3) {
      toast.show('Escreva ao menos 3 caracteres.');
      return;
    }
    if (Date.now() - lastSent.current < RATE_LIMIT_MS) {
      toast.show('Calma! Aguarde alguns segundos antes de comentar de novo.');
      return;
    }
    const lower = clean.toLowerCase();
    if (SPAM_WORDS.some((word) => lower.includes(word))) {
      toast.show('Comentário bloqueado pelo filtro anti-spam.');
      return;
    }
    setSending(true);
    await addComment(lot.id, clean);
    lastSent.current = Date.now();
    setBody('');
    setSending(false);
    toast.show('Comentário publicado.');
  };

  return (
    <Sheet
      open={Boolean(lot)}
      onClose={onClose}
      title="Comentários do lote"
      subtitle={lot ? `${lot.title} • ${lot.city}/${lot.state}` : undefined}
      tall
    >
      {lot ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
            <span className="text-[11px] text-muted">
              {comments.length} comentário{comments.length === 1 ? '' : 's'} público
              {comments.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => void toggleLike(lot)}
              className="flex items-center gap-1.5 text-[11px]"
            >
              <HeartIcon size={14} filled={Boolean(state.liked[lot.id])} />
              {likeCount(lot)}
            </button>
          </div>

          <ul className="space-y-2.5">
            {comments.length === 0 ? (
              <li className="rounded-xl border border-line p-4 text-center text-[11.5px] text-muted">
                Nenhum comentário ainda. Puxe assunto com o vendedor.
              </li>
            ) : null}
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-xl border border-line bg-surface-2 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="font-semibold">{comment.author_name}</span>
                  <span className="flex items-center gap-0.5 rounded border border-line px-1 text-[8.5px] text-muted">
                    <FlagIcon size={8} />
                    {comment.author_country}
                  </span>
                  <span className="ml-auto text-[9.5px] text-faint">
                    {timeAgo(comment.created_at, now)}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink">{comment.body}</p>
                <div className="mt-1.5 flex items-center gap-2 text-[9.5px] text-faint">
                  <span>
                    {comment.author_country === 'BR' ? 'Brasil' : 'Paraguai'}{' '}
                    {countryFlag(comment.author_country)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      reportComment(lot.id, comment.id);
                      toast.show('Denúncia registrada. O comentário é ocultado após 3 denúncias.');
                    }}
                    className="ml-auto underline-offset-2 hover:underline"
                  >
                    Denunciar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="sticky bottom-0 rounded-xl border border-line bg-surface p-2">
            <div className="flex items-end gap-2">
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value.slice(0, 480))}
                rows={2}
                placeholder="Tem vídeo atualizado? Qual o frete?"
                className="field min-h-[44px] resize-none text-[12px]"
              />
              <button
                type="button"
                onClick={() => void submit()}
                disabled={sending}
                className="btn-primary h-[42px] w-[42px] shrink-0 p-0"
                aria-label="Publicar comentário"
              >
                <SendIcon size={16} />
              </button>
            </div>
            <p className="mt-1 text-[9.5px] text-faint">
              Sem links, sem spam. Denúncias são revisadas e podem ocultar o comentário.
            </p>
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
