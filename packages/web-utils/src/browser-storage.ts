import { createMemoryStorageAdapter, type StorageAdapter } from '@zhenbei/unilibs-utils';
import { getSafeStorage } from './safe-storage.js';

export function createBrowserStorageAdapter(storage?: Storage): StorageAdapter {
  const resolvedStorage = storage ?? getSafeStorage();

  if (!resolvedStorage) {
    return createMemoryStorageAdapter();
  }

  return {
    getItem: (key: string) => resolvedStorage.getItem(key),
    setItem: (key: string, value: string) => {
      resolvedStorage.setItem(key, value);
    },
    removeItem: (key: string) => {
      resolvedStorage.removeItem(key);
    },
    keys: () => Object.keys(resolvedStorage),
  };
}
