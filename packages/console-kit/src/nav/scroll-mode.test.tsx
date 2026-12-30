import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { builtinNavLayouts } from './builtin-nav-layouts';
import { MixedNavShell } from './mixed-nav-shell';
import { NavScrollModeProvider, useNavScrollMode } from '@zhenbei/unilibs-antd-ui';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(cleanup);

function Probe({ onProbe }: { onProbe: (mode: string) => void }) {
  onProbe(useNavScrollMode());
  return null;
}

describe('NavScrollModeProvider', () => {
  it('消费方读到最近 shell 写入的模式', () => {
    let seen: string | undefined;
    render(
      <NavScrollModeProvider value='page'>
        <Probe onProbe={(mode) => (seen = mode)} />
      </NavScrollModeProvider>,
    );
    expect(seen).toBe('page');
  });

  it('注入 page 模式配套 CSS：收敛 rc-table 强制的表体纵向滚动（overflow-y: scroll 内联）', () => {
    render(
      <NavScrollModeProvider value='page'>
        <div>x</div>
      </NavScrollModeProvider>,
    );
    // React 19 precedence 样式提升至 <head>，不在渲染容器内（fill-card.test 同款断言）
    const css = Array.from(document.querySelectorAll('style'))
      .map((tag) => tag.textContent ?? '')
      .join('\n');
    expect(css).toContain("[data-nav-scroll-mode='page'] .ant-table-body");
    expect(css).toContain('overflow-y: hidden');
    expect(css).toContain('max-height: none');
    // 分页器在表下空白带上下居中：上方留白对齐卡体 padding-bottom
    expect(css).toContain("[data-nav-scroll-mode='page'] .ant-table-pagination.ant-pagination");
    expect(css).toContain('margin-top: 24px !important');
  });
});

describe('壳层 Content 滚动模式标记（data-nav-scroll-mode）', () => {
  const baseProps = {
    menu: [],
    brand: 'Console',
    theme: 'light' as const,
    fixedHeader: true,
    fixSidebar: true,
    activeKey: undefined,
    onActivate: () => {},
    onCollapsedChange: () => {},
    collapsed: false,
    responsive: { screenMode: 'desktop' as const, overlayOpen: false, onOverlayOpenChange: () => {} },
    content: <div>CONTENT</div>,
  };

  it.each(builtinNavLayouts)('$mode 只限制正文宽度，滚动容器保持全宽', ({ Shell }) => {
    render(<Shell {...baseProps} scrollMode='viewport' />);
    const content = screen.getByText('CONTENT').parentElement!;
    const scroll = document.querySelector<HTMLElement>('[data-nav-scroll-mode]')!;
    expect(content).not.toBe(scroll);
    expect(scroll.contains(content)).toBe(true);
    document.documentElement.dataset.contentWidth = 'fixed';
    try {
      expect(getComputedStyle(content).maxWidth).toBe('1440px');
      expect(getComputedStyle(content).marginInline).toBe('auto');
      expect(getComputedStyle(scroll).maxWidth).not.toBe('1440px');
      document.documentElement.dataset.contentWidth = 'fluid';
      expect(getComputedStyle(content).display).toBe('contents');
    } finally {
      delete document.documentElement.dataset.contentWidth;
    }
  });

  it("page 模式 Content 带 data-nav-scroll-mode='page'", () => {
    render(<MixedNavShell {...baseProps} scrollMode='page' />);
    expect(document.querySelector(".ant-layout-content[data-nav-scroll-mode='page']")).toBeTruthy();
    expect(screen.getByText('CONTENT')).toBeTruthy();
  });

  it('viewport 模式带 viewport 标记（CSS 规则零匹配，行为不变）', () => {
    render(<MixedNavShell {...baseProps} scrollMode='viewport' />);
    expect(document.querySelector(".ant-layout-content[data-nav-scroll-mode='viewport']")).toBeTruthy();
  });
});
