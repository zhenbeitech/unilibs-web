import { describe, expect, it, vi } from 'vitest';

/**
 * useRouteParams 契约：透传当前实例 router.params；router / params 缺失回退空对象。
 * Taro 经 vi.mock 工厂接到可变桩（kit 无 Taro 运行时——同 taro-api-mock 手法）。
 */
const state = vi.hoisted(() => ({ current: undefined as { router?: { params?: Record<string, string | undefined> } } | undefined }));

vi.mock('virtual:taro/api', () => ({
  default: {
    getCurrentInstance: () => state.current,
  },
}));

describe('lifecycle/use-route-params', () => {
  it('透传当前实例 router.params', async () => {
    const { useRouteParams } = await import('./use-route-params');
    state.current = { router: { params: { id: '42', from: 'share' } } };
    expect(useRouteParams()).toEqual({ id: '42', from: 'share' });
  });

  it('router 无 params 时回退空对象', async () => {
    const { useRouteParams } = await import('./use-route-params');
    state.current = { router: {} };
    expect(useRouteParams()).toEqual({});
  });
});
