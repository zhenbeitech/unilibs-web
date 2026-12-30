import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, createPersistStore, useStore } from './create-store';
import { act, renderHook } from '@testing-library/react';

/**
 * 零依赖 store 契约：订阅/Object.is 短路；持久化仓库的 {version, state} 包装
 * 水合、版本迁移、裸 state 迁移、150ms 防抖落盘、存储不可用降级。
 * 使用内存适配器验证写入与读取。
 */
describe('store/create-store', () => {
  let mem: Record<string, unknown>;

  const storage = {
    read: vi.fn((key: string) => mem[key]),
    write: vi.fn((key: string, value: unknown) => {
      mem[key] = value;
    }),
  };

  beforeEach(() => {
    mem = {};
    storage.read.mockReset();
    storage.write.mockReset();
  });

  it('createStore：setState 函数式/直传、订阅通知、Object.is 短路', () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.setState({ count: 1 });
    expect(listener).toHaveBeenCalledTimes(1);
    store.setState((prev) => ({ count: prev.count + 1 }));
    expect(store.getState().count).toBe(2);
    // 同引用 setState 不通知
    store.setState(store.getState());
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.setState({ count: 9 });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('useStore：全量订阅与 selector 切片', () => {
    const store = createStore({ key: 'a' as string, extra: 1 });
    const { result } = renderHook(() => useStore(store, (state) => state.key));
    expect(result.current).toBe('a');
    act(() => store.setState({ key: 'b', extra: 1 }));
    expect(result.current).toBe('b');
  });

  it('createPersistStore：同版本水合 = initial 浅合并 persisted state', () => {
    mem['kv'] = { version: 2, state: { key: 'saved' } };
    const store = createPersistStore<{ key: string; flag?: boolean }>({
      storage,
      key: 'kv',
      version: 2,
      initial: { key: 'init', flag: false },
    });
    expect(store.getState()).toEqual({ key: 'saved', flag: false });
  });

  it('createPersistStore：版本不一致走 migrate(state, fromVersion)', () => {
    mem['kv'] = { version: 1, state: { legacy: true } };
    const migrate = vi.fn((legacy: unknown, fromVersion: number) => {
      expect(fromVersion).toBe(1);
      expect(legacy).toEqual({ legacy: true });
      return { key: 'migrated' };
    });
    const store = createPersistStore<{ key: string }>({
      storage,
      key: 'kv',
      version: 2,
      initial: { key: 'init' },
      migrate,
    });
    expect(migrate).toHaveBeenCalledTimes(1);
    expect(store.getState().key).toBe('migrated');
  });

  it('createPersistStore：无版本包装的裸 state 走 migrate(parsed, 0)', () => {
    mem['kv'] = { key: 'pinia-era' };
    const migrate = vi.fn((legacy: unknown, fromVersion: number) => {
      expect(fromVersion).toBe(0);
      return { key: (legacy as { key: string }).key };
    });
    const store = createPersistStore<{ key: string }>({
      storage,
      key: 'kv',
      version: 2,
      initial: { key: 'init' },
      migrate,
    });
    expect(store.getState().key).toBe('pinia-era');
  });

  it('createPersistStore：migrate 返回 null/undefined 保留 initial', () => {
    mem['kv'] = { version: 1, state: { junk: true } };
    const store = createPersistStore<{ key: string }>({
      storage,
      key: 'kv',
      version: 2,
      initial: { key: 'init' },
      migrate: () => null,
    });
    expect(store.getState().key).toBe('init');
  });

  it('createPersistStore：写侧 150ms 防抖，包 {version, state} 落盘', () => {
    vi.useFakeTimers();
    try {
      const store = createPersistStore<{ key: string }>({
        storage,
        key: 'kv',
        version: 3,
        initial: { key: 'init' },
      });
      store.setState({ key: 'one' });
      store.setState({ key: 'two' });
      expect(mem['kv']).toBeUndefined();
      vi.advanceTimersByTime(200);
      expect(mem['kv']).toEqual({ version: 3, state: { key: 'two' } });
    } finally {
      vi.useRealTimers();
    }
  });

  it('createPersistStore：存储不可用退化为纯内存', () => {
    storage.read.mockImplementation(() => {
      throw new Error('storage disabled');
    });
    storage.write.mockImplementation(() => {
      throw new Error('storage disabled');
    });
    const store = createPersistStore<{ key: string }>({
      storage,
      key: 'kv',
      version: 1,
      initial: { key: 'init' },
    });
    expect(store.getState().key).toBe('init');
    store.setState({ key: 'mem-only' });
    expect(store.getState().key).toBe('mem-only');
  });
});
