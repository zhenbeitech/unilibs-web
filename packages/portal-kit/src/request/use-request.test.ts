import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRequest } from './use-request';

/**
 * useRequest 契约：deps 必传（挂载即拉）、data 初始为 null、附带 refresh()；
 * 失败收敛为 Error；卸载后不再 setState。
 */
describe('request/use-request', () => {
  it('初始状态：loading=true, error=null, data=null', () => {
    // 永不决绝的请求：只看首帧，微任务不落 state（避免 act 外更新告警）
    const asyncFn = vi.fn(() => new Promise<string>(() => {}));
    const { result } = renderHook(() => useRequest(asyncFn, []));
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();
    expect(result.current.data).toBeNull();
  });

  it('run 成功：data 更新为返回值，loading 复位', async () => {
    const asyncFn = vi.fn().mockResolvedValue('result');
    const { result } = renderHook(() => useRequest(asyncFn, []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe('result');
    expect(result.current.error).toBeNull();
    expect(asyncFn).toHaveBeenCalledTimes(1);
  });

  it('失败：error 被设置为 Error，data 保持 null，loading 复位', async () => {
    const asyncFn = vi.fn().mockRejectedValue(new Error('network error'));
    const { result } = renderHook(() => useRequest(asyncFn, []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('network error');
    expect(result.current.data).toBeNull();
  });

  it('非 Error 抛出物收敛为 Error（String 包装）', async () => {
    const asyncFn = vi.fn().mockRejectedValue('boom');
    const { result } = renderHook(() => useRequest(asyncFn, []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('boom');
  });

  it('deps 变化重新执行', async () => {
    const asyncFn = vi.fn((city_id: string) => Promise.resolve(`data-${city_id}`));
    const { result, rerender } = renderHook(({ city_id }) => useRequest(() => asyncFn(city_id), [city_id]), {
      initialProps: { city_id: 'paris' },
    });
    await waitFor(() => expect(result.current.data).toBe('data-paris'));

    rerender({ city_id: 'rome' });
    await waitFor(() => expect(result.current.data).toBe('data-rome'));
    expect(asyncFn).toHaveBeenCalledTimes(2);
  });

  it('refresh()：不换 deps 重新拉取', async () => {
    const asyncFn = vi.fn(() => Promise.resolve(Date.now()));
    const { result } = renderHook(() => useRequest(asyncFn, []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    const first = result.current.data;
    act(() => {
      result.current.refresh();
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(asyncFn).toHaveBeenCalledTimes(2);
    expect(result.current.data).toBeGreaterThanOrEqual(first!);
  });
});
