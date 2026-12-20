import { useCallback, useEffect, useState } from 'react';

const SESSION_KEY = 'arroboi.sponsors.hidden';
const EVENT = 'arroboi:sponsors-visibility';

function readHidden(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/** Oculta todos os slots de publicidade apenas na sessão atual do navegador. */
export function useSponsorVisibility() {
  const [hidden, setHidden] = useState(readHidden);

  useEffect(() => {
    const sync = () => setHidden(readHidden());
    window.addEventListener('storage', sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const hide = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* sessionStorage indisponível */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const show = useCallback(() => {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* sessionStorage indisponível */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { hidden, hide, show };
}
