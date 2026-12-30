// @vitest-environment jsdom
/** useResourceMutation 契约：成功提示/失效/回调 + 失败提示三形态（默认 toast / 关闭 / 接管）。 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { useResourceMutation } from './use-resource-mutation';

const messageSpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('antd', async (importOriginal) => {
  const actual = await importOriginal<typeof import('antd')>();
  return {
    ...actual,
    App: { ...actual.App, useApp: () => ({ message: messageSpies }) },
  };
});

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return { wrapper, invalidateSpy };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('useResourceMutation', () => {
  it('成功：toast 文案 + 按 invalidate 前缀失效 + onSuccess 回调', async () => {
    const { wrapper, invalidateSpy } = createWrapper();
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useResourceMutation({ mutationFn: async (id: string) => id, success: '已删除', invalidate: [['a', 'b']], onSuccess }), { wrapper });

    await act(() => result.current.mutateAsync('x'));

    expect(messageSpies.success).toHaveBeenCalledWith('已删除');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['a', 'b'] });
    expect(onSuccess).toHaveBeenCalledWith('x', 'x');
    expect(messageSpies.error).not.toHaveBeenCalled();
  });

  it('success 函数返回 undefined 则不提示', async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useResourceMutation({ mutationFn: async () => 1, success: () => undefined }), { wrapper });

    await act(() => result.current.mutateAsync());

    expect(messageSpies.success).not.toHaveBeenCalled();
  });

  it('默认失败：本地 toast Error.message', async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useResourceMutation({ mutationFn: async () => Promise.reject(new Error('网络错误')) }), { wrapper });

    await expect(act(() => result.current.mutateAsync())).rejects.toThrow('网络错误');

    expect(messageSpies.error).toHaveBeenCalledWith('网络错误');
  });

  it('errorFeedback: false 关闭本地提示（全局 MutationCache 兜底宿主形态），onError 观察回调仍触发', async () => {
    const { wrapper } = createWrapper();
    const onError = vi.fn();
    const { result } = renderHook(() => useResourceMutation({ mutationFn: async () => Promise.reject(new Error('gone')), errorFeedback: false, onError }), { wrapper });

    await expect(act(() => result.current.mutateAsync())).rejects.toThrow('gone');

    expect(messageSpies.error).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });

  it('errorFeedback 函数接管提示文案', async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useResourceMutation({ mutationFn: async () => Promise.reject(new Error('raw')), errorFeedback: () => '自定义失败文案' }),
      { wrapper },
    );

    await expect(act(() => result.current.mutateAsync())).rejects.toThrow('raw');

    expect(messageSpies.error).toHaveBeenCalledWith('自定义失败文案');
  });
});
