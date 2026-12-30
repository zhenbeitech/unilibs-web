// 声明文件随源码一起被下游包编译，确保 @tarojs/components 桥类型在各包 tsc 程序里可解析；
// 该 d.ts 是纯 ambient 声明（非模块），只能经 reference 进入程序，不能用 import 形式
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path='./taro-components.d.ts' />
import { Button as NutButton, Empty as NutEmpty } from '@nutui/nutui-react-taro';
import { Text as TaroText, View as TaroView } from '@tarojs/components';

import { toneColors, toneWeakColors } from '@zhenbei/unilibs-design-tokens';
import type { Tone } from '@zhenbei/unilibs-design-tokens';
import type { ReactNode } from 'react';

export function StatusTag(props: { text: string; tone: Tone }) {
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

export function SectionHeader({ title, extra }: { title: string; extra?: ReactNode }) {
  return (
    <TaroView style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
      <TaroText style={{ fontWeight: 600, fontSize: 14 }}>{title}</TaroText>
      {extra}
    </TaroView>
  );
}

export function EmptyState({
  description,
  title,
  action,
}: {
  description: string;
  title?: string;
  action?: { text: string; onClick(): void };
}) {
  return (
    <>
      <NutEmpty description={[title, description].filter(Boolean).join(' · ')} />
      {action && (
        <TaroView style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
          <NutButton type='primary' size='small' onClick={action.onClick}>
            {action.text}
          </NutButton>
        </TaroView>
      )}
    </>
  );
}
