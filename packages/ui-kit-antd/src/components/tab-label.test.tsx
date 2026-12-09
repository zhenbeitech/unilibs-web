import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { TabLabel } from './tab-label';

afterEach(() => {
  cleanup();
});

describe('TabLabel', () => {
  it('渲染 icon 与文本', () => {
    render(<TabLabel icon={<i data-testid="tab-icon" />} text="成员管理" />);

    expect(screen.getByTestId('tab-icon')).toBeDefined();
    expect(screen.getByText('成员管理')).toBeDefined();
  });

  it('无 tips 时不渲染说明小图标', () => {
    const { container } = render(<TabLabel icon={<i data-testid="tab-icon" />} text="成员管理" />);

    expect(container.querySelectorAll('svg')).toHaveLength(0);
  });

  it('tips 传入时渲染说明小图标（svg 载体）', () => {
    const { container } = render(<TabLabel icon={<i data-testid="tab-icon" />} text="成员管理" tips="本页签功能说明" />);

    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });

  it('extra 后置元素正常渲染', () => {
    render(<TabLabel icon={<i data-testid="tab-icon" />} text="成员管理" extra={<span>extra-badge</span>} />);

    expect(screen.getByText('extra-badge')).toBeDefined();
  });
});
