import { Dispatch, SetStateAction, useCallback, useEffect, useState } from 'react';
import { clearConnectionsCache } from '@/lib/connectionsCache';
import { clearListingsCache } from '@/lib/listingsCache';

// Remembers what each screen last showed, even after the app is closed,
// so it appears at once. Screens still refresh quietly in the background.
const PREFIX = 'creet_c:';
const store = new Map<string, unknown>();
let ready = false; // saved copies are only read after the first paint

function disk(key: string): unknown {
  if (!ready || key.startsWith('search.')) return undefined;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function wipeDisk() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  } catch {
    // storage unavailable
  }
}

function save(key: string, value: unknown) {
  store.set(key, value);
  if (key.startsWith('search.')) return;
  try {
    const raw = JSON.stringify(value);
    if (raw === undefined || raw.length > 200000) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, raw);
  } catch {
    wipeDisk(); // full: start again
  }
}

export const hasCache = (key: string) => store.has(key) || disk(key) !== undefined;

export function clearPageCache() {
  store.clear();
  wipeDisk();
  clearConnectionsCache();
  clearListingsCache();
}

export function useCachedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const read = (): T => {
    if (store.has(key)) return store.get(key) as T;
    const saved = disk(key);
    if (saved === undefined) return initial;
    store.set(key, saved);
    return saved as T;
  };
  const [state, setState] = useState<{ key: string; value: T }>(() => ({ key, value: read() }));
  let value = state.value;
  if (state.key !== key) {
    value = read();
    setState({ key, value });
  }
  useEffect(() => {
    ready = true;
    if (store.has(key)) return;
    const saved = disk(key);
    if (saved === undefined) return;
    store.set(key, saved);
    setState({ key, value: saved as T });
  }, [key]);
  const set = useCallback((next: SetStateAction<T>) => {
    setState((prev) => {
      if (prev.key !== key) return prev;
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev.value) : next;
      save(key, v);
      return { key, value: v };
    });
  }, [key]);
  return [value, set];
}
