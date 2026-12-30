import { useSyncExternalStore } from 'react';

/** Host owns storage, schema and write policy. Snapshots must be stable between updates. */
export interface PreferenceStore<T> {
  subscribe: (notify: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
}

export function usePreferences<T>({ subscribe, getSnapshot, getServerSnapshot }: PreferenceStore<T>): T {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
