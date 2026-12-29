// 声明文件随源码一起被下游包编译，确保 @tarojs/components 桥类型在各包 tsc 程序里可解析；
// 该 d.ts 是纯 ambient 声明（非模块），只能经 reference 进入程序，不能用 import 形式
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path='./taro-components.d.ts' />
/**
 * L3 · Taro kit（user 小程序/H5）：UiKit 的 Taro 实现。
 * View/Text 桥 @tarojs/components（user app 的 vite/vitest alias 会桥到虚拟模块，
 * 应用代码不直接 import @tarojs/* 的约定由本包统一承担）；按钮/空态用 NutUI。
 */

import { Button as NutButton, Empty as NutEmpty } from '@nutui/nutui-react-taro';
import { Text as TaroText, View as TaroView } from '@tarojs/components';

import { toneColors, toneWeakColors } from '@zhenbei/unilibs-design-tokens';
import type { Tone, UiKit } from '@zhenbei/unilibs-ui-kit-core';

function InlineTag(props: { text: string; tone: Tone }) {
  return (
    <TaroView
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 6,
        fontSize: 12,
        lineHeight: '18px',
        color: toneColors[props.tone],
        background: toneWeakColors[props.tone],
      }}
    >
      {props.text}
    </TaroView>
  );
}

export function createTaroKit(): UiKit {
  return {
    View: (props) => (
      <TaroView className={props.className} style={props.style}>
        {props.children}
      </TaroView>
    ),
    Text: (props) => (
      <TaroText className={props.className} style={props.style}>
        {props.children}
      </TaroText>
    ),
    Button: (props) => (
      <NutButton type={props.tone === 'primary' ? 'primary' : 'default'} size={props.size === 'small' ? 'small' : 'normal'} onClick={props.onClick}>
        {props.text}
      </NutButton>
    ),
    Tag: (props) => <InlineTag text={props.text} tone={props.tone} />,
    Empty: (props) => <NutEmpty description={props.description} />,
  };
}
