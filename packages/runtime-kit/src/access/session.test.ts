import { beforeEach, describe, expect, it } from 'vitest';

import { createLocalStorageSessionStore, sessionPrefixKeys } from './session';

/**
 * 内存版 Storage 桩，直接定义到 window.localStorage（getSafeStorage 的读取源）。
 * 不依赖 vitest 环境是否注入全局 localStorage——jsdom 29 在默认 opaque origin
 * （about:blank）下不注入该全局，跨环境（各宿主应用与独立 checkout）都能跑。
 */
function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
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
      store.set(key, String(value));
    },
  };
}

let storage: Storage;

describe('access/session：SessionTokenStore 默认实现', () => {
  beforeEach(() => {
    storage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', { value: storage, configurable: true, writable: true });
  });

  it('prefix 糖生成四键布局', () => {
    expect(sessionPrefixKeys('example-app')).toEqual({
      accessTokenKey: 'example-app_access_token',
      refreshTokenKey: 'example-app_refresh_token',
      tenantIdKey: 'example-app_tenant_id',
      tenantCodeKey: 'example-app_tenant_code',
    });
  });

  it('读写闭环 + hasAccessToken', () => {
    const store = createLocalStorageSessionStore('hostx');
    expect(store.hasAccessToken()).toBe(false);

    store.setTokens('at-1', 'rt-1');
    expect(store.getAccessToken()).toBe('at-1');
    expect(store.getRefreshToken()).toBe('rt-1');
    expect(store.hasAccessToken()).toBe(true);
    expect(storage.getItem('hostx_access_token')).toBe('at-1');
  });

  it('hasAccessToken 过滤历史脏值（字符串 "null"/"undefined"）', () => {
    storage.setItem('hostx_access_token', 'null');
    const store = createLocalStorageSessionStore('hostx');
    expect(store.hasAccessToken()).toBe(false);
  });

  it('clearSessionContext 清 token 与租户上下文', () => {
    const store = createLocalStorageSessionStore('hostx');
    store.setTokens('at-1', 'rt-1');
    store.setTenantId('t-1');
    store.setTenantCode('tc-1');

    store.clearSessionContext();

    expect(store.getAccessToken()).toBe('');
    expect(store.getTenantId()).toBe('');
    expect(store.getTenantCode()).toBe('');
  });
});
