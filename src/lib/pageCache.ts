import { Dispatch, SetStateAction, useCallback, useState } from 'react';
import { clearConnectionsCache } from '@/lib/connectionsCache';
import { clearListingsCache } from '@/lib/listingsCache';

// Remembers what each screen last showed, so going back to it is instant.
// Screens still refresh quietly in the background.
const store = new Map<string, unknown>();

export const hasCache = (key: string) => store.has(key);

export function clearPageCache() {
  store.clear();
  clearConnectionsCache();
  clearListingsCache();
}

export function useCachedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const read = () => (store.has(key) ? (store.get(key) as T) : initial);
  const [state, setState] = useState<{ key: string; value: T }>(() => ({ key, value: read() }));
  let value = state.value;
  if (state.key !== key) {
    value = read();
    setState({ key, value });
  }
  const set = useCallback((next: SetStateAction<T>) => {
    setState((prev) => {
      if (prev.key !== key) return prev;
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev.value) : next;
      store.set(key, v);
      return { key, value: v };
    });
  }, [key]);
  return [value, set];
}
