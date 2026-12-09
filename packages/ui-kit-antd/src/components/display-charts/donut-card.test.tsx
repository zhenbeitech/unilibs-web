/**
 * DonutCard 渲染冒烟测试：环形 + 右侧图例在 jsdom 内 setOption 不抛、环心文案
 * 有挂有摘、标题行与容器高度落位。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DonutCard } from './donut-card';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

const SAMPLE_DATA = [
  { name: '竞品 A', value: 34 },
  { name: '示例', value: 28 },
  { name: '竞品 B', value: 17 },
  { name: '其他', value: 21 },
];

describe('DonutCard', () => {
  it('环形渲染不抛（echarts setOption 接受 option），标题行出卡片头', () => {
    const { container } = render(<DonutCard title='声量份额' data={SAMPLE_DATA} centerLabel='28%' height={240} />);

    expect(screen.getByText('声量份额')).toBeTruthy();
    expect(container.querySelector('.ant-card-head')).toBeTruthy();

    const chart = container.querySelector<HTMLDivElement>('.ant-card-body > div');
    expect(chart?.style.height).toBe('240px');
  });

  it('centerLabel 有挂有摘（echarts title 组件随 props 增删）', () => {
    const { rerender } = render(<DonutCard title='声量份额' data={SAMPLE_DATA} centerLabel='28%' />);

    // 环心文案进 echarts title 组件（画布内不可查文本，仅保证传参渲染不抛）
    rerender(<DonutCard title='声量份额' data={SAMPLE_DATA} />);
    // 卸载重挂一次：不抛即通过（centerLabel 缺省 → option 不含 title 组件）
    rerender(<DonutCard title='声量份额' data={SAMPLE_DATA} centerLabel='21%' />);
  });
});
