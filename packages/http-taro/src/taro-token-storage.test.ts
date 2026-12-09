import { beforeEach, describe, expect, it } from 'vitest';
import Taro from './test/taro-api-mock';
import { TaroTokenStorage } from './taro-token-storage';

/**
 * TaroTokenStorage 契约：键名注入、''/缺值归一 null、单 token 写入、清空。
 * Taro 经 vitest alias 桥到内存 map 替身（kit 无 Taro 运行时，不装真实包）。
 */
describe('taro-token-storage', () => {
  beforeEach(() => {
    Taro.__resetForTests();
  });

  it('缺值归一为 null（Taro 空串语义）', () => {
    const s = new TaroTokenStorage({ accessTokenKey: 'a', refreshTokenKey: 'r' });
    expect(s.getAccessToken()).toBeNull();
    expect(s.getRefreshToken()).toBeNull();
  });

  it('setTokens 写双键、get 双读', () => {
    const s = new TaroTokenStorage({ accessTokenKey: 'app_access', refreshTokenKey: 'app_refresh' });
    s.setTokens('at-1', 'rt-1');
    expect(s.getAccessToken()).toBe('at-1');
    expect(s.getRefreshToken()).toBe('rt-1');
  });

  it('setAccessToken 只写 access 键', () => {
    const s = new TaroTokenStorage({ accessTokenKey: 'app_access', refreshTokenKey: 'app_refresh' });
    s.setAccessToken('at-2');
    expect(s.getAccessToken()).toBe('at-2');
    expect(s.getRefreshToken()).toBeNull();
  });

  it('clearTokens 清双键', () => {
    const s = new TaroTokenStorage({ accessTokenKey: 'a', refreshTokenKey: 'r' });
    s.setTokens('at', 'rt');
    s.clearTokens();
    expect(s.getAccessToken()).toBeNull();
    expect(s.getRefreshToken()).toBeNull();
  });

  it('键名注入隔离：不同实例的键互不串', () => {
    const appA = new TaroTokenStorage({ accessTokenKey: 'app_a_access', refreshTokenKey: 'app_a_refresh' });
    const appB = new TaroTokenStorage({ accessTokenKey: 'app_b_access', refreshTokenKey: 'app_b_refresh' });
    appA.setAccessToken('a-token');
    appB.setAccessToken('b-token');
    expect(appA.getAccessToken()).toBe('a-token');
    expect(appB.getAccessToken()).toBe('b-token');
  });
});
