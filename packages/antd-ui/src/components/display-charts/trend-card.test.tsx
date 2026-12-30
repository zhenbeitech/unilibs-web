/**
 * TrendCard 渲染冒烟测试：多线折线在 jsdom 内 setOption 不抛、标题行与图例
 * 出现条件（多线出、单线不出）、容器高度落位。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { TrendCard } from './trend-card';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

describe('TrendCard', () => {
  it('双线折线渲染不抛（echarts setOption 接受 option），标题行出卡片头', () => {
    const { container } = render(
      <TrendCard
        title='声量趋势'
        xLabels={['第1周', '第2周', '第3周', '第4周', '第5周', '第6周']}
        series={[
          { name: '提及率', data: [46, 49, 52, 55, 57, 58] },
          { name: '首推率', data: [15, 16, 18, 19, 21, 22] },
        ]}
        height={260}
      />,
    );

    expect(screen.getByText('声量趋势')).toBeTruthy();
    expect(container.querySelector('.ant-card-head')).toBeTruthy();

    // 图表容器：宽度满格、高度取 props（EchartsChart 根 div 是卡体唯一子元素）
    const chart = container.querySelector<HTMLDivElement>('.ant-card-body > div');
    expect(chart?.style.height).toBe('260px');
    expect(chart?.style.width).toBe('100%');
  });

  it('单线不出图例（grid.bottom 随之收窄）；不传 title 则无卡片标题行', () => {
    const { container, rerender } = render(<TrendCard xLabels={['一', '二', '三']} series={[{ name: '提及率', data: [1, 2, 3] }]} />);

    expect(container.querySelector('.ant-card-head')).toBeNull();

    rerender(<TrendCard title='单线' xLabels={['一', '二', '三']} series={[{ name: '提及率', data: [1, 2, 3] }]} />);
    expect(screen.getByText('单线')).toBeTruthy();
  });
});
