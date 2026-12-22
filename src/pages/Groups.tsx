import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { GroupCategory, GroupVisibility } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import {
  createGroup,
  groupMemberCount,
  groupSubtitle,
  isGroupMember,
  setGroupMembership,
  topicsForGroup,
} from '../lib/actions';
import { GROUP_CATEGORIES, GROUP_VISIBILITIES } from '../lib/community';
import { ChevronLeftIcon, PlusIcon, SearchIcon, UserIcon } from '../components/Icons';

/** Lista de grupos/comunidade + criação (grátis, sem plano). */
export default function Groups() {
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GroupCategory | 'all'>('all');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [newCategory, setNewCategory] = useState<GroupCategory>('nelore');
  const [visibility, setVisibility] = useState<GroupVisibility>('publico');
  const [error, setError] = useState('');

  const term = query.trim().toLowerCase();
  const groups = useMemo(
    () =>
      state.groups
        .filter((group) => (category === 'all' ? true : group.category === category))
        .filter((group) =>
          `${group.name} ${group.description} ${group.owner_handle}`.toLowerCase().includes(term),
        ),
    [state.groups, category, term],
  );

  const submit = () => {
    const result = createGroup({ name, description, category: newCategory, visibility });
    if (!result.ok) {
      setError(result.error ?? 'Não foi possível criar o grupo.');
      return;
    }
    setError('');
    setName('');
    setDescription('');
    setCreating(false);
    toast.show('Grupo criado. Você já é membro.');
    if (result.group) navigate(`/grupos/${result.group.id}`);
  };

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate('/perfil')}
          aria-label="Voltar ao perfil"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <h1 className="text-[13.5px] font-semibold">Grupos e comunidade</h1>
        <button
          type="button"
          onClick={() => setCreating((value) => !value)}
          className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-full border border-line-strong px-2.5 text-[10px] font-semibold"
        >
          <PlusIcon size={12} /> Grupo
        </button>
      </header>

      <main className="scroll-area px-4">
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
          Fóruns por interesse (Nelore, Guzerá, leilões, confinamento, transporte, fronteira,
          nutrição). Gratuito, sem plano e sem cobrança.
        </p>

        {creating ? (
          <section className="card mt-3 space-y-2 p-3">
            <p className="text-[12px] font-semibold">Criar grupo</p>
            <label className="block">
              <span className="label mb-1 block">Nome</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
                placeholder="Ex.: Nelore MS — recria e engorda"
              />
            </label>
            <label className="block">
              <span className="label mb-1 block">Descrição</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={2}
                maxLength={280}
                className="field resize-none"
                placeholder="Objetivo do grupo, praças e regras de convivência"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="label mb-1 block">Categoria</span>
                <select
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value as GroupCategory)}
                  className="field"
                >
                  {GROUP_CATEGORIES.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label mb-1 block">Visibilidade</span>
                <select
                  value={visibility}
                  onChange={(event) => setVisibility(event.target.value as GroupVisibility)}
                  className="field"
                >
                  {GROUP_VISIBILITIES.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {error ? <p className="text-[10.5px] text-muted">{error}</p> : null}
            <button type="button" onClick={submit} className="btn-primary w-full text-[12px]">
              Criar grupo grátis
            </button>
          </section>
        ) : null}
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-2.5 py-2">
          <SearchIcon size={14} className="text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar grupo"
            aria-label="Buscar grupo"
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-faint"
          />
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`chip ${category === 'all' ? 'chip-active' : ''}`}
          >
            Todos
          </button>
          {GROUP_CATEGORIES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setCategory(option.key)}
              className={`chip ${category === option.key ? 'chip-active' : ''}`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="mt-2 space-y-2 pb-4">
          {groups.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-[11px] text-muted">
              Nenhum grupo nesta busca. Crie o primeiro com “+ Grupo”.
            </p>
          ) : null}
          {groups.map((group) => {
            const joined = isGroupMember(group.id);
            return (
              <article key={group.id} className="card p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/grupos/${group.id}`}
                      className="block truncate text-[12.5px] font-semibold"
                    >
                      {group.name}
                    </Link>
                    <p className="text-[9.5px] text-muted">{groupSubtitle(group)}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[8.5px] uppercase tracking-wide text-muted">
                    {groupMemberCount(group.id)} membros
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-muted">
                  {group.description}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[9.5px] text-faint">
                    <UserIcon size={11} /> @{group.owner_handle} •{' '}
                    {topicsForGroup(group.id).length} tópicos
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/grupos/${group.id}`}
                      className="inline-flex min-h-9 items-center rounded-full border border-line px-2.5 text-[9.5px] font-medium"
                    >
                      Abrir fórum
                    </Link>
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
                      className={`inline-flex min-h-9 items-center rounded-full px-2.5 text-[9.5px] font-semibold ${
                        joined ? 'border border-line text-muted' : 'bg-invert text-ink-invert'
                      }`}
                    >
                      {joined ? 'Sair' : 'Entrar'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}

