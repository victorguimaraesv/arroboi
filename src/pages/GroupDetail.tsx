import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { GroupCategory } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useNow } from '../hooks/useNow';
import { useToast } from '../components/Toast';
import {
  addTopicReply,
  createGroupTopic,
  findGroup,
  groupMemberCount,
  groupSubtitle,
  isGroupMember,
  repliesForTopic,
  setGroupMembership,
  topicsForGroup,
} from '../lib/actions';
import { GROUP_CATEGORIES, groupCategoryLabel } from '../lib/community';
import { timeAgo } from '../lib/format';
import { uploadImage } from '../lib/storage';
import { ChevronLeftIcon, ImageIcon, PlusIcon, SearchIcon, UserIcon, XIcon } from '../components/Icons';

/** Fórum do grupo: tópicos, respostas em thread, busca e foto opcional. */
export default function GroupDetail() {
  const { id } = useParams();
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const now = useNow();
  const group = findGroup(id);
  const joined = group ? isGroupMember(group.id) : false;

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tag, setTag] = useState<GroupCategory>(group?.category ?? 'geral');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const photoInput = useRef<HTMLInputElement>(null);

  const topics = useMemo(() => {
    if (!group) return [];
    const term = search.trim().toLowerCase();
    return topicsForGroup(group.id).filter((topic) =>
      term
        ? `${topic.title} ${topic.body} ${topic.author_handle} ${topic.category}`
            .toLowerCase()
            .includes(term)
        : true,
    );
  }, [group, search, state.groupTopics]);

  if (!group) {
    return (
      <>
        <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5">
          <button
            type="button"
            onClick={() => navigate('/grupos')}
            aria-label="Voltar"
            className="rounded-full border border-line p-1.5"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <h1 className="text-[13.5px] font-semibold">Grupo</h1>
        </header>
        <main className="scroll-area px-4">
          <div className="mt-6 rounded-2xl border border-dashed border-line p-6 text-center">
            <p className="text-[12.5px] font-semibold">Grupo não encontrado</p>
            <p className="mt-1 text-[11px] text-muted">
              Ele pode ter sido removido ou o link está incorreto.
            </p>
            <Link to="/grupos" className="btn-primary mt-3 inline-flex px-4 text-[11px]">
              Ver grupos
            </Link>
          </div>
        </main>
      </>
    );
  }

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file, 'topics', 1200);
      setPhoto(url);
      toast.show('Foto anexada ao tópico.');
    } catch {
      toast.show('Não foi possível anexar a foto.');
    } finally {
      setBusy(false);
    }
  };

  const submitTopic = () => {
    const result = createGroupTopic({ groupId: group.id, title, body, category: tag, photoUrl: photo || undefined });
    if (!result.ok) {
      setError(result.error ?? 'Não foi possível publicar.');
      return;
    }
    setError('');
    setTitle('');
    setBody('');
    setPhoto('');
    setCreating(false);
    toast.show('Tópico publicado.');
  };

  const reply = (topicId: string) => {
    const result = addTopicReply(topicId, drafts[topicId] ?? '');
    if (!result.ok) {
      toast.show(result.error ?? 'Não foi possível responder.');
      return;
    }
    setDrafts((current) => ({ ...current, [topicId]: '' }));
    toast.show('Resposta publicada.');
  };

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate('/grupos')}
          aria-label="Voltar aos grupos"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[13.5px] font-semibold">{group.name}</h1>
          <p className="truncate text-[9.5px] text-muted">
            {groupSubtitle(group)} • {groupMemberCount(group.id)} membros
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const result = setGroupMembership(group.id, !joined);
            toast.show(
              result.ok
                ? joined
                  ? 'Você saiu do grupo.'
                  : 'Você entrou no grupo.'
                : (result.error ?? 'Não foi possível.'),
            );
          }}
          className={`inline-flex min-h-9 shrink-0 items-center rounded-full px-2.5 text-[9.5px] font-semibold ${
            joined ? 'border border-line text-muted' : 'bg-invert text-ink-invert'
          }`}
        >
          {joined ? 'Sair' : 'Entrar'}
        </button>
      </header>

      <main className="scroll-area px-4">
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted">{group.description}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-[9.5px] text-faint">
          <UserIcon size={11} /> criado por @{group.owner_handle}
        </p>

        {joined ? (
          <button
            type="button"
            onClick={() => setCreating((value) => !value)}
            className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-xl border border-line-strong text-[11px] font-semibold"
          >
            <PlusIcon size={13} /> Novo tópico
          </button>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-line px-3 py-2 text-[10.5px] text-muted">
            Entre no grupo para criar tópicos e responder.
          </p>
        )}

        {creating && joined ? (
          <section className="card mt-2 space-y-2 p-3">
            <label className="block">
              <span className="label mb-1 block">Título</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="field"
                placeholder="Ex.: Melhor época para vender bezerro em MS"
              />
            </label>
            <label className="block">
              <span className="label mb-1 block">Mensagem</span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={3}
                maxLength={2000}
                className="field resize-none"
                placeholder="Contexto, praça, preço e o que você quer discutir"
              />
            </label>
            <label className="block">
              <span className="label mb-1 block">Tag</span>
              <select
                value={tag}
                onChange={(event) => setTag(event.target.value as GroupCategory)}
                className="field"
              >
                {GROUP_CATEGORIES.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-[9.5px]"
              >
                <ImageIcon size={12} /> {photo ? 'Trocar foto' : 'Foto (opcional)'}
              </button>
              {photo ? (
                <button
                  type="button"
                  onClick={() => setPhoto('')}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-2 text-[9.5px] text-muted"
                >
                  <XIcon size={11} /> Remover
                </button>
              ) : null}
              <input
                ref={photoInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => void pickPhoto(event.target.files?.[0])}
              />
              {busy ? <span className="text-[9.5px] text-muted">comprimindo…</span> : null}
            </div>
            {photo ? (
              <img src={photo} alt="Prévia do tópico" className="h-28 w-full rounded-xl object-cover" />
            ) : null}
            {error ? <p className="text-[10.5px] text-muted">{error}</p> : null}
            <button type="button" onClick={submitTopic} className="btn-primary w-full text-[12px]">
              Publicar tópico
            </button>
          </section>
        ) : null}


        <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-2.5 py-2">
          <SearchIcon size={14} className="text-muted" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar tópico"
            aria-label="Buscar tópico"
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-faint"
          />
        </div>

        <div className="mt-2 space-y-2 pb-4">
          {topics.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-[11px] text-muted">
              Nenhum tópico ainda. {joined ? 'Crie o primeiro acima.' : 'Entre para participar.'}
            </p>
          ) : null}
          {topics.map((topic) => {
            const thread = repliesForTopic(topic.id);
            return (
              <article key={topic.id} className="card p-3" data-topic-id={topic.id}>
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 text-[12px] font-semibold leading-snug">{topic.title}</p>
                  <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-muted">
                    {groupCategoryLabel(topic.category)}
                  </span>
                </div>
                <p className="mt-0.5 text-[9.5px] text-faint">
                  @{topic.author_handle} • {timeAgo(topic.created_at, now)}
                </p>
                <p className="mt-1.5 whitespace-pre-line text-[10.5px] leading-relaxed text-muted">
                  {topic.body}
                </p>
                {topic.photo_url ? (
                  <img
                    src={topic.photo_url}
                    alt=""
                    className="mt-2 h-32 w-full rounded-xl object-cover"
                  />
                ) : null}

                {thread.length ? (
                  <ul className="mt-2 space-y-1.5 border-l border-line pl-2">
                    {thread.map((item) => (
                      <li key={item.id} className="rounded-lg bg-surface-2 px-2 py-1.5">
                        <p className="text-[9px] text-faint">
                          @{item.author_handle} • {timeAgo(item.created_at, now)}
                        </p>
                        <p className="text-[10.5px] leading-relaxed">{item.body}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {joined ? (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      value={drafts[topic.id] ?? ''}
                      onChange={(event) =>
                        setDrafts((current) => ({ ...current, [topic.id]: event.target.value }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          reply(topic.id);
                        }
                      }}
                      placeholder="Responder no tópico"
                      aria-label={`Responder ${topic.title}`}
                      className="field flex-1 py-1.5 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => reply(topic.id)}
                      className="inline-flex min-h-9 items-center rounded-full bg-invert px-3 text-[9.5px] font-semibold text-ink-invert"
                    >
                      Responder
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}

