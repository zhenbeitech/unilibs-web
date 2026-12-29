import { describe, expect, it } from 'vitest';

import { isStorageLike, readJson, writeJson } from './safe-storage';

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('safe-storage', () => {
  it('isStorageLike：鸭子校验，缺 setItem 的桩返回 false', () => {
    expect(isStorageLike(createMemoryStorage())).toBe(true);
    expect(isStorageLike({ getItem: () => null })).toBe(false);
    expect(isStorageLike(undefined)).toBe(false);
  });

  it('readJson/writeJson 读写闭环（注入 storage）', () => {
    const storage = createMemoryStorage();
    expect(writeJson('k', { a: 1 }, { storage })).toBe(true);
    expect(readJson('k', { a: 0 }, { storage })).toEqual({ a: 1 });
  });

  it('readJson 三重容错：键不存在/坏 JSON/无 storage 均回落默认值', () => {
    const storage = createMemoryStorage({ broken: '{oops' });
    expect(readJson('missing', 'fb', { storage })).toBe('fb');
    expect(readJson('broken', 'fb', { storage })).toBe('fb');
    expect(readJson('any', 'fb', {})).toBe('fb');
  });

  it('writeJson：写入抛错时返回 false 而非抛出', () => {
    const quota: Storage = {
      ...createMemoryStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(writeJson('k', 1, { storage: quota })).toBe(false);
  });
});
