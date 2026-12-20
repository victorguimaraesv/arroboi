import { useSyncExternalStore } from 'react';
import { store } from '../lib/store';

export function useAppState() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
