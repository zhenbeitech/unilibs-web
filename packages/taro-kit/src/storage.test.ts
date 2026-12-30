import { afterEach, expect, it, vi } from 'vitest';
import Taro from 'virtual:taro/api';
import { createTaroPersistStore } from './storage';

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it('retains the original Taro key, JSON input and versioned object format', () => {
  vi.useFakeTimers();
  vi.mocked(Taro.getStorageSync).mockReturnValueOnce('{"version":1,"state":{"count":3}}');
  const store = createTaroPersistStore({ key: 'basket', version: 1, initial: { count: 0 } });
  expect(Taro.getStorageSync).toHaveBeenCalledWith('basket');
  expect(store.getState()).toEqual({ count: 3 });
  store.setState({ count: 4 });
  vi.advanceTimersByTime(150);
  expect(Taro.setStorageSync).toHaveBeenCalledWith('basket', { version: 1, state: { count: 4 } });
  expect(localStorage.getItem('basket')).toBeNull();
});
