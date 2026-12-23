import { useEffect, useState } from 'react';

/**
 * Relógio compartilhado dos rótulos relativos ("agora", "há 5 min", "ontem").
 *
 * BUG CORRIGIDO: `timeAgo()` era chamado apenas durante o render e nada
 * re-renderizava depois — o store não muda sozinho. Num PWA aberto por horas
 * (ou num feed parado) o "há 2 h" ficava congelado para sempre.
 *
 * Aqui um único `setInterval` alimenta todos os componentes inscritos, e o
 * relógio é acordado na hora quando a aba volta do background
 * (`visibilitychange`), que é exatamente quando o usuário repara no atraso.
 */
const TICK_MS = 30_000;

let current = Date.now();
let timer: number | undefined;
let visibilityBound = false;
const listeners = new Set<() => void>();

function tick() {
  current = Date.now();
  listeners.forEach((listener) => listener());
}

function onVisibility() {
  if (document.visibilityState === 'visible') tick();
}

function subscribe(listener: () => void): void {
  listeners.add(listener);
  if (document.visibilityState === 'visible' && Date.now() - current >= TICK_MS) tick();
  if (timer === undefined) timer = window.setInterval(tick, TICK_MS);
  if (!visibilityBound && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
    visibilityBound = true;
  }
}

function unsubscribe(listener: () => void): void {
  listeners.delete(listener);
  if (listeners.size) return;
  if (timer !== undefined) {
    window.clearInterval(timer);
    timer = undefined;
  }
  if (visibilityBound) {
    document.removeEventListener('visibilitychange', onVisibility);
    visibilityBound = false;
  }
}

/** "Agora" em milissegundos, atualizado a cada 30 s (e ao voltar para a aba). */
export function useNow(): number {
  const [, setValue] = useState(current);
  useEffect(() => {
    const listener = () => setValue(current);
    subscribe(listener);
    return () => unsubscribe(listener);
  }, []);
  return current;
}
