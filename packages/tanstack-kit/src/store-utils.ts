import { useEffect, useState } from 'react';
import type { Store, Subscription } from '@tanstack/store';

export interface PersistOptions<T> {
  key: string;
  partialize?: (state: T) => Partial<T>;
  storage?: Storage;
}

function toCleanup(subscription: Subscription): () => void {
  return () => {
    subscription.unsubscribe();
  };
}

export function persistStore<T>(store: Store<T>, options: PersistOptions<T>): () => void {
  const { key, partialize = (state) => state as Partial<T> } = options;
  const storage = options.storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);

  const isStorageAvailable = (() => {
    if (!storage) {
      return false;
    }

    try {
      const test = '__storage_test__';
      storage.setItem(test, test);
      storage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  })();

  if (!isStorageAvailable || !storage) {
    console.warn(`[persistStore] Storage not available for "${key}", persistence disabled`);
    return () => {};
  }

  try {
    const storedValue = storage.getItem(key);
    if (storedValue) {
      const parsedState = JSON.parse(storedValue) as Partial<T>;
      store.setState((current) => ({ ...current, ...parsedState }));
    }
  } catch (error) {
    console.warn(`[persistStore] Failed to restore state for "${key}":`, error);
  }

  const unsubscribe = store.subscribe(() => {
    try {
      const partialState = partialize(store.state);
      storage.setItem(key, JSON.stringify(partialState));
    } catch (error) {
      console.warn(`[persistStore] Failed to persist state for "${key}":`, error);
    }
  });

  return toCleanup(unsubscribe);
}

export function useStore<T, TSelected = T>(store: Store<T>, selector?: (state: T) => TSelected): TSelected {
  const [state, setState] = useState(() => (selector ? selector(store.state) : (store.state as unknown as TSelected)));

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      const newState = selector ? selector(store.state) : (store.state as unknown as TSelected);

      setState((prev) => {
        if (prev === newState) {
          return prev;
        }

        if (typeof newState === 'object' && newState !== null && !Array.isArray(newState)) {
          const prevKeys = Object.keys(prev as object);
          const newKeys = Object.keys(newState as object);

          if (prevKeys.length === newKeys.length && prevKeys.every((key) => (prev as any)[key] === (newState as any)[key])) {
            return prev;
          }
        }

        return newState;
      });
    });

    return toCleanup(unsubscribe);
  }, [store, selector]);

  return state;
}
