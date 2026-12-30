/**
 * RadarCard 渲染冒烟测试：五维浅填充在 jsdom 内 setOption 不抛、标题行与容器
 * 高度落位、多系列叠加渲染稳定。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { RadarCard } from './radar-card';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

const SAMPLE_INDICATORS = [
  { name: '豆包', max: 100 },
  { name: 'DeepSeek', max: 100 },
  { name: '元宝', max: 100 },
  { name: '千问', max: 100 },
  { name: '百度文心', max: 100 },
];

describe('RadarCard', () => {
  it('五维双系列渲染不抛（echarts setOption 接受 option），标题行出卡片头', () => {
    const { container } = render(
      <RadarCard
        title='平台可见度'
        indicators={SAMPLE_INDICATORS}
        series={[
          { name: '示例品牌', values: [82, 74, 68, 60, 55] },
          { name: '竞品 A', values: [70, 65, 72, 64, 58] },
        ]}
        height={260}
      />,
    );

    expect(screen.getByText('平台可见度')).toBeTruthy();
    expect(container.querySelector('.ant-card-head')).toBeTruthy();

    const chart = container.querySelector<HTMLDivElement>('.ant-card-body > div');
    expect(chart?.style.height).toBe('260px');
  });

  it('单系列 + 指定线色渲染不抛（series.color 通道）', () => {
    render(<RadarCard indicators={SAMPLE_INDICATORS} series={[{ name: '示例品牌', values: [82, 74, 68, 60, 55], color: '#ff3b5c' }]} />);
  });
});
