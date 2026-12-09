// @vitest-environment jsdom
/** createFillCardFamily 工厂契约：三件套形态、暗色表面注入、fill 分支与 FilterCard/FillPane 结构。 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { createFillCardFamily } from './fill-card';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积
afterEach(cleanup);

function createFamily(isDarkMode: boolean) {
  return createFillCardFamily({ useIsDarkMode: () => ({ isDarkMode }) });
}

describe('createFillCardFamily', () => {
  it('FillCard 浅色下打 fill-card 标记类、不注入抬升表面', () => {
    const { FillCard } = createFamily(false);
    const { container } = render(
      <FillCard>
        <p>内容</p>
      </FillCard>,
    );
    expect(screen.getByText('内容')).toBeTruthy();
    expect(container.querySelector('.fill-card')).toBeTruthy();
    expect(container.querySelector('.fill-card-surface')).toBeNull();
  });

  it('FillCard 暗色下打 fill-card-surface 标记类并注入抬升卡面样式', () => {
    const { FillCard } = createFamily(true);
    const { container } = render(
      <FillCard>
        <p>内容</p>
      </FillCard>,
    );
    expect(container.querySelector('.fill-card.fill-card-surface')).toBeTruthy();
    const style = container.querySelector<HTMLElement>('.fill-card')?.getAttribute('style') ?? '';
    expect(style).toContain('display: flex');
  });

  it('fill=false 时保持自然高度（不注入实测填充高度）', () => {
    const { FillCard } = createFamily(false);
    const { container } = render(<FillCard fill={false}>自然高度</FillCard>);
    const style = container.querySelector<HTMLElement>('.fill-card')?.getAttribute('style') ?? '';
    expect(style).not.toContain('height');
  });

  it('FilterCard 紧凑查询卡：fill 关闭 + 紧凑 body + 底部 8px 分隔', () => {
    const { FilterCard } = createFamily(false);
    const { container } = render(<FilterCard>筛选</FilterCard>);
    expect(screen.getByText('筛选')).toBeTruthy();
    const card = container.querySelector<HTMLElement>('.fill-card');
    expect(card?.getAttribute('style')).toContain('margin-bottom: 8px');
  });

  it('FillPane 非卡片形态：div 容器打 fill-card 类并随 fill 收放', () => {
    const { FillPane } = createFamily(false);
    const { container, rerender } = render(<FillPane>面板</FillPane>);
    expect(screen.getByText('面板')).toBeTruthy();
    const pane = container.querySelector<HTMLElement>('div.fill-card');
    expect(pane).toBeTruthy();
    expect(pane?.getAttribute('style')).toContain('flex-direction: column');
    rerender(<FillPane fill={false}>面板</FillPane>);
    expect(container.querySelector<HTMLElement>('div.fill-card')?.getAttribute('style') ?? '').not.toContain('height');
  });

  it('配套 CSS 随组件注入（表格填充链与暗色表面规则单源）', () => {
    const { FillCard } = createFamily(false);
    render(<FillCard>内容</FillCard>);
    // React 19 precedence 样式提升至 <head>，不在渲染容器内
    const css = Array.from(document.querySelectorAll('style'))
      .map((tag) => tag.textContent ?? '')
      .join('\n');
    expect(css).toContain('.fill-card .ant-table-wrapper');
    expect(css).toContain('.fill-card-surface .ant-table');
  });
});
