/**
 * Taro 虚拟模块最小声明（随包走，taro-adapter / taro-token-storage 的编译期类型来源）。
 *
 * Taro 宿主（如 apps/user）由构建插件提供 'virtual:taro/api' 真实实现；
 * 非宿主环境仅做类型声明不做实现。同 ui-kit-taro 的 taro-components.d.ts 手法。
 */
declare module 'virtual:taro/api' {
  interface TaroRequestParam<T = unknown> {
    url: string;
    method?: string;
    data?: unknown;
    header?: Record<string, string>;
    timeout?: number;
    success?: (res: T) => void;
    fail?: (err: { errMsg: string }) => void;
  }

  interface Taro {
    request<T = unknown>(param: TaroRequestParam<T>): Promise<T>;
    getStorageSync: (key: string) => string;
    setStorageSync: (key: string, value: string) => void;
    removeStorageSync: (key: string) => void;
  }

  const Taro: Taro;
  export default Taro;
}
