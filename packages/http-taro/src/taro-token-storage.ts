import Taro from 'virtual:taro/api';
import type { TokenStorage } from '@zhenbei/unilibs-http';

/**
 * C 端 token 存取——Taro 存储层（weapp 为 wx storage，h5 由 Taro 适配到 localStorage）。
 *
 * 键名是产品决策（各宿主应用各自持有），宿主以构造参数注入。
 * 方法结构镜像本包 TokenStorage 契约（token-manager，结构化类型），另含 C 端
 * 单 token 语义的 setAccessToken（后端 C 端会话是单个 opaque token，无 refresh 对）。
 */

export interface TaroTokenStorageKeys {
  accessTokenKey: string;
  refreshTokenKey: string;
}

export class TaroTokenStorage implements TokenStorage {
  private readonly keys: TaroTokenStorageKeys;

  constructor(keys: TaroTokenStorageKeys) {
    this.keys = keys;
  }

  getAccessToken(): string | null {
    return Taro.getStorageSync(this.keys.accessTokenKey) || null;
  }

  getRefreshToken(): string | null {
    return Taro.getStorageSync(this.keys.refreshTokenKey) || null;
  }

  setTokens(accessToken: string, refreshToken: string): void {
    Taro.setStorageSync(this.keys.accessTokenKey, accessToken);
    Taro.setStorageSync(this.keys.refreshTokenKey, refreshToken);
  }

  /** 后端 C 端会话是单个 opaque token（无 refresh 对），静默登录专用 */
  setAccessToken(accessToken: string): void {
    Taro.setStorageSync(this.keys.accessTokenKey, accessToken);
  }

  clearTokens(): void {
    Taro.removeStorageSync(this.keys.accessTokenKey);
    Taro.removeStorageSync(this.keys.refreshTokenKey);
  }
}
