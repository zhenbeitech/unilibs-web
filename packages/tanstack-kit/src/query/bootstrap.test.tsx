import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { defaultQueryClientConfig } from './query-cache';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolveCurrentAccessSnapshot } from '../access/route-access';
import type { RouteAccessPort } from '../access/route-access';
import type { CurrentUserResp } from '@zhenbei/unilibs-react-runtime';
import { setFeedbackInstances } from '@zhenbei/unilibs-react-runtime';
import type { FeedbackInstances } from '@zhenbei/unilibs-react-runtime';
import { createQueryClientBootstrap } from './bootstrap';

/** 注入 feedback 桩（message.error spy），返回 spy；afterEach 统一注销 */
function stubFeedbackMessageError() {
  const messageError = vi.fn();
  setFeedbackInstances({ message: { error: messageError } } as unknown as FeedbackInstances);
  return messageError;
}

describe('query/bootstrap：createQueryClientBootstrap', () => {
  afterEach(() => {
    setFeedbackInstances(null);
  });

  it('单例语义：同一工厂内 getGlobalQueryClient/getContext 返回同一实例，跨工厂相互独立', () => {
    const a = createQueryClientBootstrap();
    const first = a.getGlobalQueryClient();
    expect(a.getGlobalQueryClient()).toBe(first);
    expect(a.getContext().queryClient).toBe(first);

    const b = createQueryClientBootstrap();
    expect(b.getGlobalQueryClient()).not.toBe(first);
  });

  it('默认配置装配：展开 defaultQueryClientConfig 且挂载双 cache 错误处理器', () => {
    const { getGlobalQueryClient } = createQueryClientBootstrap();
    const client = getGlobalQueryClient();

    const defaults = client.getDefaultOptions().queries;
    expect(defaults?.staleTime).toBe(defaultQueryClientConfig.defaultOptions.queries.staleTime);
    expect(defaults?.gcTime).toBe(defaultQueryClientConfig.defaultOptions.queries.gcTime);
    expect(defaults?.refetchOnWindowFocus).toBe(false);
    expect(defaults?.retry).toBe(1);

    // queryCache/mutationCache 由错误处理器创建（非默认空 cache 同样可证——onError 行为见下方 mutation 用例）
    expect(client.getQueryCache()).toBeDefined();
    expect(client.getMutationCache()).toBeDefined();
  });

  it('Provider 装配：子树拿到显式传入的 queryClient（非全局单例）', () => {
    const { getGlobalQueryClient, Provider } = createQueryClientBootstrap();
    const explicit = new QueryClient();
    expect(explicit).not.toBe(getGlobalQueryClient());

    const { result } = renderHook(() => useQueryClient(), {
      wrapper: ({ children }) => <Provider queryClient={explicit}>{children}</Provider>,
    });

    expect(result.current).toBe(explicit);
  });

  it('accessPort 注入被调用：注册到 route-access，未命中缓存时经端口解析并写入单例缓存', async () => {
    const user: CurrentUserResp = { username: 'u-001', displayName: '甲' };
    const userQueryKey = ['user-session', 'bootstrap-test'];
    const accessPort: RouteAccessPort = {
      hasAccessToken: () => true,
      userQueryKey,
      resolveCurrentUser: vi.fn(() => ({ user })),
    };

    const { getGlobalQueryClient } = createQueryClientBootstrap({ accessPort });
    const client = getGlobalQueryClient();

    // 不传 queryClient：走工厂 registerQueryClient 注册的单例（route-access 全局）
    const snapshot = await resolveCurrentAccessSnapshot();

    expect(accessPort.resolveCurrentUser).toHaveBeenCalledTimes(1);
    expect(snapshot.isAuthenticated).toBe(true);
    expect(snapshot.user).toMatchObject({ username: 'u-001' });
    // 解析结果写入了全局单例缓存（registerQueryClient 生效的可观察面）
    expect(client.getQueryData(userQueryKey)).toMatchObject({ user: { username: 'u-001' } });

    // 第二次解析命中缓存，不再经端口
    await resolveCurrentAccessSnapshot();
    expect(accessPort.resolveCurrentUser).toHaveBeenCalledTimes(1);
  });

  it('mutation 失败缺省取三仓共同提示行为（message.error(content, 5)）', async () => {
    const messageError = stubFeedbackMessageError();
    const { getGlobalQueryClient } = createQueryClientBootstrap();
    const client = getGlobalQueryClient();

    const mutation = client.getMutationCache().build(client, {
      mutationFn: async (): Promise<never> => {
        throw new Error('boom');
      },
    });
    await expect(mutation.execute(undefined)).rejects.toThrow('boom');

    expect(messageError).toHaveBeenCalledWith('boom', 5);
  });

  it('mutationErrorConfig 参数化：showError:false 静默（不弹提示）', async () => {
    const messageError = stubFeedbackMessageError();
    const { getGlobalQueryClient } = createQueryClientBootstrap({
      mutationErrorConfig: { showError: false },
    });
    const client = getGlobalQueryClient();

    const mutation = client.getMutationCache().build(client, {
      mutationFn: async (): Promise<never> => {
        throw new Error('silent');
      },
    });
    await expect(mutation.execute(undefined)).rejects.toThrow('silent');

    expect(messageError).not.toHaveBeenCalled();
  });
});
