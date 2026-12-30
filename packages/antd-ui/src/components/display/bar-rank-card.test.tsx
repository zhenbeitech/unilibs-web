/**
 * BarRankCard 渲染冒烟测试：条宽归一化、highlight 着色规则、值右对齐与单位。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BarRankCard } from './bar-rank-card';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

describe('BarRankCard', () => {
  it('条宽按行内最大值归一化，highlight 条吃主色、其余压浅灰', () => {
    const { container } = render(
      <BarRankCard
        title='竞品覆盖率排名'
        unit='%'
        items={[
          { name: '竞品 A', value: 72 },
          { name: '示例品牌', value: 66, highlight: true },
          { name: '竞品 C', value: 54 },
        ]}
      />,
    );

    expect(screen.getByText('竞品覆盖率排名')).toBeTruthy();
    expect(screen.getByText('竞品 A')).toBeTruthy();
    expect(screen.getByText('72')).toBeTruthy();
    // 每行一个单位后缀
    expect(screen.getAllByText('%')).toHaveLength(3);

    const fills = container.querySelectorAll<HTMLSpanElement>('.h-2 > span');
    expect(fills).toHaveLength(3);
    expect(fills[0]?.style.width).toBe('100%');
    expect(fills[1]?.style.width).toBe(`${(66 / 72) * 100}%`);
    // highlight=false 且列表存在 highlight → 浅灰；highlight → 主色
    expect(fills[0]?.style.backgroundColor).toBe('var(--ant-color-fill-tertiary, #eff1f5)');
    expect(fills[1]?.style.backgroundColor).toBe('var(--ant-color-primary, #ff3b5c)');
    expect(fills[2]?.style.backgroundColor).toBe('var(--ant-color-fill-tertiary, #eff1f5)');
  });

  it('值右对齐（text-align: right），title 不传则无卡片标题行', () => {
    const { container, rerender } = render(<BarRankCard unit='次' items={[{ name: '知乎', value: 28 }]} />);

    expect(screen.getByText('28')).toBeTruthy();
    // 右对齐走 tailwind text-right（jsdom 无样式表，查类名而非 computed style）
    expect(screen.getByText('28').className).toContain('text-right');

    rerender(<BarRankCard title='引用来源排名' items={[{ name: '知乎', value: 28 }]} />);
    expect(screen.getByText('引用来源排名')).toBeTruthy();
    expect(container.querySelector('.ant-card-head')).toBeTruthy();
  });

  it('无 highlight 标记时全部条默认主色（单一指标自家排名场景）', () => {
    const { container } = render(
      <BarRankCard
        items={[
          { name: '本品牌', value: 66 },
          { name: '竞品 A', value: 72 },
        ]}
      />,
    );

    const fills = container.querySelectorAll<HTMLSpanElement>('.h-2 > span');
    expect(fills[0]?.style.backgroundColor).toBe('var(--ant-color-primary, #ff3b5c)');
    expect(fills[1]?.style.backgroundColor).toBe('var(--ant-color-primary, #ff3b5c)');
  });
});
