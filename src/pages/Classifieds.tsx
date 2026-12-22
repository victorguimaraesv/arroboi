import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeftIcon, ChevronRightIcon, TagIcon, TruckIcon, UserIcon } from '../components/Icons';

/**
 * Classificados da cadeia pecuária — rota reservada.
 *
 * A tela completa (publicar/buscar caminhão, frota, vagas na fazenda e
 * emprego) ainda não existe: aqui só o lugar reservado e o que vai entrar,
 * sem dados fictícios nem formulário que não salva.
 */
const PILARES = [
  {
    Icon: TruckIcon,
    title: 'Caminhões e frota',
    body: 'Venda e compra de boiadeiro, carreta, tanque e implementos.',
  },
  {
    Icon: TagIcon,
    title: 'Vagas na fazenda',
    body: 'Capataz, peão, tratorista, veterinário, gerente e confinamento.',
  },
  {
    Icon: UserIcon,
    title: 'Emprego e serviços',
    body: 'Quem procura e quem oferece mão de obra, frete e serviços no campo.',
  },
];

export default function Classifieds() {
  const navigate = useNavigate();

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
        <h1 className="text-[13.5px] font-semibold">Classificados</h1>
        <span className="ml-auto rounded-full border border-line px-2 py-0.5 text-[8.5px] uppercase tracking-wide text-muted">
          em breve
        </span>
      </header>

      <main className="scroll-area px-4">
        <section className="card mt-3 p-3">
          <p className="text-[13px] font-semibold">Classificados (em breve)</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            Espaço reservado para o que não é anúncio de gado. Entra em operação depois do feed e
            do perfil profissional.
          </p>
        </section>

        <ul className="mt-3 space-y-2">
          {PILARES.map(({ Icon, title, body }) => (
            <li key={title} className="card flex items-start gap-2.5 p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line">
                <Icon size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-semibold">{title}</span>
                <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-[9.5px] leading-relaxed text-faint">
          Ainda não abre para publicação nem busca. Nada é cobrado: quando liberar, entra na mesma
          conta e no mesmo @usuario do perfil.
        </p>

        <div className="mt-3 space-y-2">
          <Link to="/publicar" className="btn-primary w-full text-[11.5px]">
            Publicar gado agora
          </Link>
          <Link
            to="/comercial"
            className="flex items-center justify-center gap-1 rounded-xl border border-line px-3 py-2.5 text-[10.5px] font-medium text-muted"
          >
            Falar com a equipe
            <ChevronRightIcon size={12} />
          </Link>
        </div>
      </main>
    </>
  );
}
