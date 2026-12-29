/**
 * 会话 token 存储（接口 + 默认实现）
 *
 * @description 键名是宿主产品决策：SessionTokenStore 是接口正本（宿主可实现自己的
 * 存储），createLocalStorageSessionStore 是 kit 的默认实现，键名全量可配（prefix
 * 只是便捷糖）。默认实现走 @zhenbei/unilibs-web-utils safe-storage 防御封套——Safari 隐私
 * 模式/配额异常静默降级，不抛错。
 */

import { getSafeStorage } from '@zhenbei/unilibs-web-utils';

/** 会话 token 存储接口（宿主可实现替换；access 域与宿主 stores 共用同一实例的键） */
export interface SessionTokenStore {
  getAccessToken(): string;
  getRefreshToken(): string;
  setAccessToken(token: string): void;
  setRefreshToken(token: string): void;
  setTokens(accessToken: string, refreshToken: string): void;
  clearTokens(): void;
  hasAccessToken(): boolean;
  getTenantId(): string;
  setTenantId(tenantId: string): void;
  getTenantCode(): string;
  setTenantCode(tenantCode: string): void;
  clearSessionContext(): void;
  useAuthToken(): {
    getToken: () => string;
    setToken: (token: string) => void;
  };
}

export interface SessionTokenStoreKeys {
  accessTokenKey: string;
  refreshTokenKey?: string;
  tenantIdKey?: string;
  tenantCodeKey?: string;
}

/** prefix 糖：`sessionPrefixKeys('example-app')` → `{prefix}_access_token` 等四键 */
export function sessionPrefixKeys(prefix: string): SessionTokenStoreKeys {
  return {
    accessTokenKey: `${prefix}_access_token`,
    refreshTokenKey: `${prefix}_refresh_token`,
    tenantIdKey: `${prefix}_tenant_id`,
    tenantCodeKey: `${prefix}_tenant_code`,
  };
}

/** 默认 localStorage 实现（防御性：无存储环境读写一律空值/无操作） */
export function createLocalStorageSessionStore(keys: SessionTokenStoreKeys | string): SessionTokenStore {
  const resolved: SessionTokenStoreKeys = typeof keys === 'string' ? sessionPrefixKeys(keys) : keys;

  function read(key?: string): string {
    return (key && getSafeStorage()?.getItem(key)) || '';
  }

  function write(key: string | undefined, value: string): void {
    if (!key) return;
    getSafeStorage()?.setItem(key, value);
  }

  function remove(key: string | undefined): void {
    if (!key) return;
    getSafeStorage()?.removeItem(key);
  }

  const store: SessionTokenStore = {
    getAccessToken: () => read(resolved.accessTokenKey),
    getRefreshToken: () => read(resolved.refreshTokenKey),
    setAccessToken: (token) => write(resolved.accessTokenKey, token),
    setRefreshToken: (token) => write(resolved.refreshTokenKey, token),
    setTokens: (accessToken, refreshToken) => {
      write(resolved.accessTokenKey, accessToken);
      write(resolved.refreshTokenKey, refreshToken);
    },
    clearTokens: () => {
      remove(resolved.accessTokenKey);
      remove(resolved.refreshTokenKey);
    },
    hasAccessToken: () => {
      const token = read(resolved.accessTokenKey);
      return !!token && token !== 'null' && token !== 'undefined';
    },
    getTenantId: () => read(resolved.tenantIdKey),
    setTenantId: (tenantId) => write(resolved.tenantIdKey, tenantId),
    getTenantCode: () => read(resolved.tenantCodeKey),
    setTenantCode: (tenantCode) => write(resolved.tenantCodeKey, tenantCode),
    clearSessionContext: () => {
      store.clearTokens();
      remove(resolved.tenantIdKey);
      remove(resolved.tenantCodeKey);
    },
    useAuthToken: () => ({
      getToken: store.getAccessToken,
      setToken: store.setAccessToken,
    }),
  };

  return store;
}
