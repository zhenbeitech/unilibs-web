/**
 * virtual:taro/* 的最小类型声明（本仓独立 typecheck 用）。
 *
 * 运行时与消费仓测试侧永远经宿主 vite/vitest alias 桥到 Taro 虚拟模块（不安装
 * 真实包，避免与 Taro 运行时版本冲突——同 @zhenbei/unilibs-ui-kit-taro 的
 * taro-components.d.ts 手法）；宿主编译本包源码时以其自身声明为准，本文件不进
 * 宿主编译图。两处声明的公共子集即本包源码允许触达的面。
 */
declare module 'virtual:taro/api' {
  export interface TaroApi {
    getStorageSync: (key: string) => unknown;
    setStorageSync: (key: string, value: unknown) => void;
    getCurrentInstance: () => { page?: unknown; router?: { params?: Record<string, string | undefined> } };
    setTabBarStyle: (style: Record<string, unknown>) => Promise<void>;
    setBackgroundColor: (options: Record<string, unknown>) => Promise<void>;
    setNavigationBarColor: (options: Record<string, unknown>) => Promise<void>;
  }
  export const Taro: TaroApi;
  export default Taro;
  export const useDidShow: (handler: () => void) => void;
  export const useDidHide: (handler: () => void) => void;
}

declare module 'virtual:taro/components' {
  import type { CSSProperties, ReactElement, ReactNode } from 'react';

  /** 点击事件最小面（弹层 stopPropagation 等宿主用法） */
  export interface TaroClickEvent {
    stopPropagation(): void;
  }

  export interface TaroViewProps {
    className?: string;
    /** weapp 主题 wrapper 会内联整串 CSS 变量声明（字符串形态） */
    style?: CSSProperties | string;
    children?: ReactNode;
    onClick?: (event: TaroClickEvent) => void;
    catchMove?: boolean;
  }

  export type TaroButtonProps = TaroViewProps & {
    openType?: string;
    hoverClass?: string;
  };

  export const View: (props: TaroViewProps) => ReactElement;
  export const Text: (props: TaroViewProps) => ReactElement;
  export const Button: (props: TaroButtonProps) => ReactElement;
}
