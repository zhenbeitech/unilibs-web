/**
 * L1 原语契约（平台无关）：多端 kit 的最小公共面。平台 kit（DOM/Taro/将来 RN）
 * 实现本接口；L2 组件只通过本接口渲染原语，禁止直接 import 任何平台库。
 * 收敛自 form-renderer FormKit 与 dvml-renderer DvmlComponentKit 的公共原语；
 * 渲染器私有原语（TextInput/DateField 等）留在各自 kit。
 */

import type { CSSProperties, ReactNode } from 'react';

import type { Tone } from '@zhenbei/unilibs-design-tokens';

/** 平台原语：返回 ReactNode 而非组件引用——kit 实现可自由映射到 antd/NutUI/RN */
export interface UiKit {
  /** 容器（DOM: div；Taro: View；RN: View） */
  View: (props: { className?: string; style?: CSSProperties; children?: ReactNode }) => ReactNode;
  /** 文本（DOM: span；Taro: Text；RN: Text） */
  Text: (props: { className?: string; style?: CSSProperties; children?: ReactNode }) => ReactNode;
  /** 操作按钮 */
  Button: (props: { text: string; tone?: Tone; size?: 'small' | 'middle'; onClick?: () => void }) => ReactNode;
  /** 状态标签（tone 来自 L0 令牌语义色） */
  Tag: (props: { text: string; tone: Tone }) => ReactNode;
  /** 空态插画面板（平台各自的原生空态呈现） */
  Empty: (props: { description: string }) => ReactNode;
}
