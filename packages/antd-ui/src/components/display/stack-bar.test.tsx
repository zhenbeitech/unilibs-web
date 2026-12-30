/**
 * StackBar 渲染冒烟测试：段宽按值分摊、图例取舍、零值段与全零兜底。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { StackBar } from './stack-bar';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

describe('StackBar', () => {
  it('段宽按 value 占总量分摊，图例只收带 label 的段', () => {
    const { container } = render(
      <StackBar
        height={8}
        segments={[
          { value: 81, color: 'var(--chart-2)', label: '正面' },
          { value: 13, color: 'var(--chart-4)', label: '中性' },
          { value: 6, color: 'var(--chart-1)', label: '负面' },
        ]}
      />,
    );

    // role=img + aria-label 提供非视觉可读的构成摘要
    expect(screen.getByRole('img', { name: '正面 81，中性 13，负面 6' })).toBeTruthy();

    const fills = container.querySelectorAll<HTMLSpanElement>('[role="img"] > span');
    expect(fills).toHaveLength(3);
    expect(fills[0]?.style.width).toBe('81%');
    expect(fills[1]?.style.width).toBe('13%');
    expect(fills[2]?.style.width).toBe('6%');
    expect(fills[0]?.style.backgroundColor).toBe('var(--chart-2)');

    expect(screen.getByText('正面')).toBeTruthy();
    expect(screen.getByText('中性')).toBeTruthy();
    expect(screen.getByText('负面')).toBeTruthy();
  });

  it('height 自定义条高；非正数段不占宽（label 段仍进 aria 摘要）', () => {
    const { container } = render(
      <StackBar
        height={6}
        segments={[
          { value: 40, color: '#ff3b5c' },
          { value: 0, color: '#10b981', label: '零值段' },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: '40，零值段 0' }).style.height).toBe('6px');
    const fills = container.querySelectorAll<HTMLSpanElement>('[role="img"] > span');
    expect(fills).toHaveLength(1);
  });

  it('全部段非正时不出填充（画布兜底可见）；无 label 段则无图例', () => {
    const { container } = render(<StackBar segments={[{ value: 0, color: '#ff3b5c' }]} />);

    expect(screen.getByRole('img').querySelectorAll('span')).toHaveLength(0);
    // 根节点只有条本身一个子元素——没有图例行
    expect(container.firstElementChild?.children).toHaveLength(1);
  });
});
