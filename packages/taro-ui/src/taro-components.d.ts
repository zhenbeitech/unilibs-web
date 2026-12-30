/**
 * @tarojs/components 的最小类型声明：运行时永远经 user app 的 vite/vitest alias
 * 桥到 Taro 虚拟模块（不安装真实包，避免与 Taro 运行时版本冲突）；这里只为
 * 本包 typecheck 提供视图原语类型。
 */
declare module '@tarojs/components' {
  import type { CSSProperties, ReactNode, ReactElement } from 'react';

  export interface TaroViewProps {
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
    onClick?: (event: unknown) => void;
  }

  export const View: (props: TaroViewProps) => ReactElement;
  export const Text: (props: TaroViewProps) => ReactElement;
}
