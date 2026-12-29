/**
 * 平台组件套件（Kit，原方案 §19 Renderer Registry 的跨端落位）：
 * 渲染语义（物料布局/主题解析/样式白名单/绑定/选中桥）的单一事实源在本包；
 * 各端以薄壳 kit 供件——user 用 Taro 原语（编译期产出 H5/weapp 双端），
 * console 用 DOM 原语（编辑器画布）。原语面刻意收窄到渲染器实际用到的
 * 7 个组件 + 2 个平台动作，跨端 props 取交集（Taro 与 DOM 都天然满足）。
 */
import { createContext } from 'react';
import type { CSSProperties, ReactNode } from 'react';

import type { DvmlAction, DvmlFeedItem } from '@zhenbei/unilibs-dvml-schema';

/** 跨端点击事件最小面：DOM/Taro 事件都带 stopPropagation（Taro 合成事件同样暴露） */
export interface DvmlTapEvent {
  stopPropagation?: () => void;
}

export interface DvmlViewProps {
  style?: CSSProperties;
  onClick?: (event?: DvmlTapEvent) => void;
  children?: ReactNode;
  /** 编辑态点选桥携带的节点 id：DOM kit 落成 data-dvml-node-id 供画布定位/浮动操作条；Taro kit 忽略 */
  dataNodeId?: string;
  /** 编辑态点选桥携带的节点 type：DOM kit 落成 data-dvml-node-type 供画布容器悬停描边；Taro kit 忽略 */
  dataNodeType?: string;
}

export interface DvmlTextProps {
  style?: CSSProperties;
  children?: ReactNode;
}

export interface DvmlImageProps {
  src: string;
  mode?: 'aspectFill' | 'aspectFit' | 'widthFix';
  style?: CSSProperties;
  /** 加载失败回调（DOM img 与 Taro Image 都原生支持），渲染器据此做占位兜底 */
  onError?: () => void;
}

export interface DvmlVideoProps {
  src: string;
  poster?: string;
  style?: CSSProperties;
}

/** 富文本：html 已在渲染器侧消毒（剔除脚本节点/内联事件）；DOM 端注入、Taro 走 RichText */
export interface DvmlRichTextProps {
  html: string;
  style?: CSSProperties;
}

export interface DvmlSwiperProps {
  autoplay?: boolean;
  interval?: number;
  circular?: boolean;
  indicatorDots?: boolean;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface DvmlSwiperItemProps {
  onClick?: (event?: DvmlTapEvent) => void;
  children?: ReactNode;
}

export interface DvmlComponentKit {
  View: (props: DvmlViewProps) => ReactNode;
  Text: (props: DvmlTextProps) => ReactNode;
  Image: (props: DvmlImageProps) => ReactNode;
  Video: (props: DvmlVideoProps) => ReactNode;
  RichText: (props: DvmlRichTextProps) => ReactNode;
  Swiper: (props: DvmlSwiperProps) => ReactNode;
  SwiperItem: (props: DvmlSwiperItemProps) => ReactNode;
}

export interface DvmlPlatformActions {
  /** M5 Action DSL 五动作（navigate/back/openUrl/toast/share）全量派发：路由注册表/返回/提示/分享都是端上的事 */
  runAction: (action: DvmlAction) => void;
  /** banner 轮播项外链（仅 http/https，§53）；weapp 端走内置 webview 容器页 */
  openExternalUrl: (url: string) => void;
  /** content-list 条目跳转：落地页由端上路由注册表决定（§21） */
  openContentItem: (item: DvmlFeedItem) => void;
}

export const DvmlKitContext = createContext<DvmlComponentKit | null>(null);
export const DvmlActionsContext = createContext<DvmlPlatformActions | null>(null);
