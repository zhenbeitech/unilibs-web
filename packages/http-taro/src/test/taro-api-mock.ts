/**
 * virtual:taro/api 的测试替身（vitest alias 指向本文件，同 portal-kit 的
 * taro-api-mock 手法——vi.mock 拦不住未解析的虚拟模块，必须走 resolve.alias）。
 * storage 接内存 map；request 不在 taro-token-storage 契约面内，占位即可。
 */
const storage = new Map<string, string>();

const Taro = {
  request: () => Promise.resolve({}),
  getStorageSync: (key: string) => storage.get(key) ?? '',
  setStorageSync: (key: string, value: string) => {
    storage.set(key, value);
  },
  removeStorageSync: (key: string) => {
    storage.delete(key);
  },
  /** 测试间清空内存 map */
  __resetForTests: () => storage.clear(),
};

export default Taro;
