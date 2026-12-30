import { useDidHide, useDidShow } from 'virtual:taro/api';

/**
 * 页面生命周期缝：统一经 virtual:taro/api 的框架 hooks 注册
 * （h5 桥与 weapp 运行时同签名，vitest 下为可注入桩）。
 * 页面组件顶层调用；onShow 里做数据刷新。
 */
export function usePageShow(handler: () => void): void {
  useDidShow(handler);
}

export function usePageHide(handler: () => void): void {
  useDidHide(handler);
}

export function usePageLifecycle(handlers: { onShow?: () => void; onHide?: () => void }): void {
  useDidShow(() => handlers.onShow?.());
  useDidHide(() => handlers.onHide?.());
}
