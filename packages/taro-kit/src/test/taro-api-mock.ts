/**
 * virtual:taro/api 的测试替身（vitest alias 指向本文件）。
 * 渲染路径不触达原生 API；storage 提供可注入的桩（测试用 mockImplementation
 * 接内存 map 走通写入→读取链路）。
 */
import { vi } from 'vitest';

const noop = vi.fn(() => Promise.resolve());

const Taro = {
  getStorageSync: vi.fn(() => ''),
  setStorageSync: vi.fn(),
  removeStorageSync: vi.fn(),
  getCurrentInstance: vi.fn(() => ({ router: { params: {} } })),
  setTabBarStyle: noop,
  setBackgroundColor: noop,
  setNavigationBarColor: noop,
} as never;

export default Taro;
export const useDidShow = vi.fn();
export const useDidHide = vi.fn();
