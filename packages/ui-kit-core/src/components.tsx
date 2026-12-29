/**
 * L2 跨端组件：只组合 UiKit 原语与 L0 令牌，不感知任何平台。
 * 显式 kit 注入（props 或 bindComponents 工厂）——不用 Provider 魔法。
 */

import type { ReactNode } from 'react';

import type { Tone } from '@zhenbei/unilibs-design-tokens';

import type { UiKit } from './kit';

/** 空态：平台空态插画 + 可选说明与动作 */
export function EmptyState(props: { kit: UiKit; description: string; title?: string; action?: { text: string; onClick: () => void } }) {
  const { kit } = props;
  const lines = [props.title, props.description].filter(Boolean).join(' · ');
  return (
    <>
      {kit.Empty({ description: lines || props.description })}
      {props.action
        ? kit.View({
            style: { display: 'flex', justifyContent: 'center', marginTop: 8 },
            children: kit.Button({ text: props.action.text, tone: 'primary', size: 'small', onClick: props.action.onClick }),
          })
        : null}
    </>
  );
}

/** 状态标签：文案 + 色调（色调映射来自 L0 预设） */
export function StatusTag(props: { kit: UiKit; text: string; tone: Tone }) {
  const { kit } = props;
  return <>{kit.Tag({ text: props.text, tone: props.tone })}</>;
}

/** 区块标题行：左侧标题 + 右侧附加内容（动作/链接） */
export function SectionHeader(props: { kit: UiKit; title: string; extra?: ReactNode }) {
  const { kit } = props;
  return kit.View({
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    children: (
      <>
        {kit.Text({ style: { fontWeight: 600, fontSize: 14 }, children: props.title })}
        {props.extra ?? null}
      </>
    ),
  });
}

// ── 业务状态 → 色调：注入式工厂（映射归宿主，机制在这里） ─────────────

/**
 * 工厂：宿主注入「业务状态 → 色调」映射，产出一个状态标签组件。
 * 业务键与取值都定义在宿主侧（L0 只留 Tone 语义），kit 不感知任何业务枚举。
 */
export function createStatusTag<TStatus extends string>(toneMap: Record<TStatus, Tone>) {
  return function StatusTagByStatus(props: { kit: UiKit; status: TStatus; text: string }) {
    return <StatusTag kit={props.kit} text={props.text} tone={toneMap[props.status]} />;
  };
}

/** 工厂：把组件集合绑定到指定 kit（平台入口包用） */
export function bindComponents(kit: UiKit) {
  return {
    EmptyState: (props: Omit<Parameters<typeof EmptyState>[0], 'kit'>) => <EmptyState kit={kit} {...props} />,
    StatusTag: (props: Omit<Parameters<typeof StatusTag>[0], 'kit'>) => <StatusTag kit={kit} {...props} />,
    SectionHeader: (props: Omit<Parameters<typeof SectionHeader>[0], 'kit'>) => <SectionHeader kit={kit} {...props} />,
  };
}
