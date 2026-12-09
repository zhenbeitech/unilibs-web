/**
 * KpiCard 渲染冒烟测试：标签/数值/单位/ⓘ/环比着色与省略行为。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { KpiCard } from './kpi-card';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

describe('KpiCard', () => {
  it('渲染标签、大数、单位与 up 环比（success 着色 + 上箭头）', () => {
    render(<KpiCard label='提及率' value={58} unit='%' trend={{ direction: 'up', text: '+5.2pp' }} />);

    expect(screen.getByText('提及率')).toBeTruthy();
    expect(screen.getByText('58')).toBeTruthy();
    expect(screen.getByText('%')).toBeTruthy();
    expect(screen.getByText('+5.2pp')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'arrow-up' })).toBeTruthy();
    // 环比着色在包裹层（箭头+文案同色），走 CSS 变量（success），变量缺席回落采样色板
    expect(screen.getByText('+5.2pp').parentElement?.style.color).toBe('var(--ant-color-success, #10b981)');
  });

  it('down 环比用 error 着色 + 下箭头；flat 用次级灰 + 减号', () => {
    render(
      <div>
        <KpiCard label='平均位置' value={5} unit='名' trend={{ direction: 'down', text: '-1' }} />
        <KpiCard label='声量份额' value='28%' trend={{ direction: 'flat', text: '持平' }} />
      </div>,
    );

    expect(screen.getByRole('img', { name: 'arrow-down' })).toBeTruthy();
    expect(screen.getByText('-1').parentElement?.style.color).toBe('var(--ant-color-error, #ff3b5c)');
    expect(screen.getByRole('img', { name: 'minus' })).toBeTruthy();
    expect(screen.getByText('持平').parentElement?.style.color).toBe('var(--ant-color-text-secondary, #6b7280)');
  });

  it('tooltip 挂在 ⓘ 图标触发器上；未传 tooltip/unit/trend 时对应元素不渲染', () => {
    const { rerender } = render(<KpiCard label='GEO 综合分' value={72} tooltip='九项 GEO 策略加权得分' />);

    expect(screen.getByRole('img', { name: 'info-circle' })).toBeTruthy();

    rerender(<KpiCard label='GEO 综合分' value={72} />);
    expect(screen.queryByRole('img', { name: 'info-circle' })).toBeNull();
    expect(screen.queryByText('名')).toBeNull();
  });
});
