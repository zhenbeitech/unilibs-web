// @vitest-environment jsdom
/**
 * 平台无关性证明：mock kit 记录原语调用，断言 L2 组件只通过 UiKit 组合，
 * 且对 tones/动作的组合语义正确。任何平台 kit 实现该接口即获得全部组件。
 */

import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { EmptyState, SectionHeader, StatusTag, bindComponents, createStatusTag } from './components';
import type { UiKit } from './kit';

function createMockKit() {
  const calls: Array<{ primitive: string; props: unknown }> = [];
  const record = (primitive: string, props: unknown) => {
    calls.push({ primitive, props });
    return null;
  };
  const kit: UiKit = {
    View: (props) => record('View', props),
    Text: (props) => record('Text', props),
    Button: (props) => record('Button', props),
    Tag: (props) => record('Tag', props),
    Empty: (props) => record('Empty', props),
  };
  return { kit, calls };
}

describe('ui-kit-core（mock kit）', () => {
  it('EmptyState：组合 Empty 与可选动作按钮', () => {
    const { kit, calls } = createMockKit();
    const onClick = vi.fn();
    render(<EmptyState kit={kit} title='暂无线索' description='先去拓客' action={{ text: '去拓客', onClick }} />);

    // 函数式原语：children 先求值（Button 在 View 构造参数中先被调用）
    // 函数式原语：children 先求值，顺序为 Empty → Button → View
    expect(calls[0]).toEqual({ primitive: 'Empty', props: { description: '暂无线索 · 先去拓客' } });
    expect(calls.find((call) => call.primitive === 'Button')?.props).toMatchObject({
      text: '去拓客',
      tone: 'primary',
      size: 'small',
    });

    render(<EmptyState kit={kit} description='只有描述' />);
    expect(calls.at(-1)).toEqual({ primitive: 'Empty', props: { description: '只有描述' } });
  });

  it('StatusTag/createStatusTag：宿主注入映射，kit 只做查表转发', () => {
    const { kit, calls } = createMockKit();
    // 宿主侧业务映射（L0 不再携带业务预设）
    const LeadStatusTag = createStatusTag({ PENDING: 'primary', CONVERTED: 'success' } as const);
    render(
      <>
        <StatusTag kit={kit} text='待分配' tone='primary' />
        <LeadStatusTag kit={kit} status='CONVERTED' text='已转化' />
      </>,
    );
    expect(calls[0]).toEqual({ primitive: 'Tag', props: { text: '待分配', tone: 'primary' } });
    // 宿主映射 CONVERTED → success
    expect(calls[1].props).toMatchObject({ text: '已转化', tone: 'success' });
  });

  it('SectionHeader：标题 + 附加区组合', () => {
    const { kit, calls } = createMockKit();
    render(<SectionHeader kit={kit} title='提交记录' />);
    expect(calls.find((call) => call.primitive === 'Text')?.props).toMatchObject({ children: '提交记录' });
    expect(calls.some((call) => call.primitive === 'View')).toBe(true);
  });

  it('bindComponents：工厂绑定后组件不再要求显式传 kit', () => {
    const { kit, calls } = createMockKit();
    const components = bindComponents(kit);
    render(<components.StatusTag text='已发布' tone='success' />);
    expect(calls[0]).toEqual({ primitive: 'Tag', props: { text: '已发布', tone: 'success' } });
  });
});
