import { Flex, Tag } from 'antd';
import { toneColors, type Tone } from '@zhenbei/unilibs-design-tokens';
import type { ReactNode } from 'react';

const colors: Record<Tone, string> = {
  primary: 'blue',
  success: 'green',
  warning: 'orange',
  error: 'red',
  neutral: 'default',
  info: 'blue',
  purple: 'purple',
};

export function StatusTag({ text, tone }: { text: string; tone: Tone }) {
  return (
    <Tag color={colors[tone]} style={{ color: tone === 'neutral' ? toneColors[tone] : undefined }}>
      {text}
    </Tag>
  );
}

export function SectionHeader({ title, extra }: { title: string; extra?: ReactNode }) {
  return (
    <Flex justify='space-between' align='center' style={{ marginBottom: 8 }}>
      <strong>{title}</strong>
      {extra}
    </Flex>
  );
}
