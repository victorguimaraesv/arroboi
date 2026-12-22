import { NavLink } from 'react-router-dom';
import { GavelIcon, HomeIcon, MenuIcon, PlusIcon, UserIcon } from './Icons';
import { AiBullIcon } from './Brand';
import { closeOverlays } from '../lib/overlayEvents';

const TABS = [
  { to: '/', label: 'Início', Icon: HomeIcon, end: true },
  { to: '/leiloes', label: 'Leilões', Icon: GavelIcon, end: false },
  { to: '/publicar', label: 'Publicar', Icon: PlusIcon, end: false, primary: true },
  { to: '/ia', label: 'IA Chat', Icon: AiBullIcon, end: false },
  { to: '/mais', label: 'Mais', Icon: MenuIcon, end: false },
];

function scrollHomeToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.querySelectorAll<HTMLElement>('.scroll-area, main').forEach((element) => {
    element.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="relative z-30 border-t border-line bg-app px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur"
    >
      <ul className="flex items-end justify-between">
        {TABS.map(({ to, label, Icon, end, primary }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              onClick={() => {
                // Fecha painéis suspensos (notificações) em qualquer aba — inclusive
                // quando o usuário toca na aba que já está ativa.
                closeOverlays();
                if (to === '/') scrollHomeToTop();
              }}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 rounded-xl py-1 transition-colors ${
                  isActive ? 'text-ink' : 'text-faint'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {primary ? (
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                        isActive ? 'border-ink bg-invert text-ink-invert' : 'border-line-strong'
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                  ) : (
                    <span className="relative flex h-5 items-center justify-center">
                      <Icon size={20} />
                      {isActive ? (
                        <span className="absolute -top-1.5 h-[2px] w-4 rounded-full bg-ink" />
                      ) : null}
                    </span>
                  )}
                  <span className={`text-[9px] ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ProfileShortcut() {
  return (
    <NavLink
      to="/perfil"
      className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-[12px]"
    >
      <UserIcon size={15} />
      Meu perfil
    </NavLink>
  );
}
