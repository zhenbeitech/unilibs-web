import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createNavBrand } from './nav-brand';
import type { NavBrandCollapseState } from './nav-brand';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(cleanup);

/** full=140 宽 svg（带品牌字样 text 节点），simple=32 宽图标（无字样） */
function svgWidth(container: HTMLElement): string | null {
  return container.querySelector('svg')?.getAttribute('width') ?? null;
}

function brandFill(container: HTMLElement): string | null {
  return container.querySelector('svg text')?.getAttribute('fill') ?? null;
}

describe('createNavBrand（品牌节点工厂）', () => {
  it('注入品牌名：侧栏类模式 + 缺省状态口（恒桌面展开）→ full Logo + 品牌字样', () => {
    const NavBrand = createNavBrand({ brandName: 'TestBrand' });
    const { container, getByText } = render(<NavBrand mode='classic' sidebarTheme='light' />);

    expect(svgWidth(container)).toBe('140');
    expect(getByText('TestBrand')).toBeTruthy();
  });

  it('useCollapseState 注入：tablet 常驻 → classic 侧栏变 simple（32px 图标轨口径）', () => {
    const useCollapseState = vi.fn(
      (_mode: string): NavBrandCollapseState => ({ screenMode: 'tablet', preferenceCollapsed: false }),
    );
    const NavBrand = createNavBrand({ brandName: 'X', useCollapseState });
    const { container } = render(<NavBrand mode='classic' sidebarTheme='light' />);

    expect(svgWidth(container)).toBe('32');
    expect(useCollapseState).toHaveBeenCalledWith('classic');
  });

  it('useCollapseState 注入：偏好折叠 → classic 侧栏变 simple', () => {
    const NavBrand = createNavBrand({
      brandName: 'X',
      useCollapseState: () => ({ screenMode: 'desktop', preferenceCollapsed: true }),
    });
    const { container } = render(<NavBrand mode='classic' sidebarTheme='light' />);
    expect(svgWidth(container)).toBe('32');
  });

  it('top 模式：无视折叠态恒 full、恒亮色（品牌驻顶栏走全局 token）', () => {
    const NavBrand = createNavBrand({
      brandName: 'X',
      useCollapseState: () => ({ screenMode: 'tablet', preferenceCollapsed: true }),
    });
    const { container } = render(<NavBrand mode='top' sidebarTheme='dark' />);

    expect(svgWidth(container)).toBe('140');
    // 顶栏不吃 sidebarTheme：暗色注入下仍按亮色 token 取字色
    expect(brandFill(container)).toBe('var(--ant-color-text)');
  });

  it('rail 模式：无视折叠态恒 simple（64px 图标轨顶）', () => {
    const NavBrand = createNavBrand({
      brandName: 'X',
      useCollapseState: () => ({ screenMode: 'desktop', preferenceCollapsed: false }),
    });
    const { container } = render(<NavBrand mode='rail' sidebarTheme='light' />);
    expect(svgWidth(container)).toBe('32');
  });

  it('classic + sidebarTheme=dark：侧栏字色随暗色（#ffffff）', () => {
    const NavBrand = createNavBrand({ brandName: 'X' });
    const { container } = render(<NavBrand mode='classic' sidebarTheme='dark' />);
    expect(brandFill(container)).toBe('#ffffff');
  });
});
