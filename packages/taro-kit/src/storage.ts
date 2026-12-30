import Taro from 'virtual:taro/api';
import { createPersistStore } from '@zhenbei/unilibs-portal-kit';
import type { PersistOptions, PortalStorage } from '@zhenbei/unilibs-portal-kit';

export const taroStorage: PortalStorage = {
  read: (key) => Taro.getStorageSync?.(key),
  write: (key, value) => Taro.setStorageSync?.(key, value),
};

export function createTaroPersistStore<T extends object>(options: Omit<PersistOptions<T>, 'storage'>) {
  return createPersistStore({ ...options, storage: taroStorage });
}
