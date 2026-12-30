import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { hasNavStatusFallback, NavStatusFallback } from './nav-status';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(cleanup);

const READY = { isLoading: false, isError: false, isAuthenticated: true, hasMenus: true };

describe('NavStatusFallback（三态兜底文案）', () => {
  it('loading：渲染 Spin 加载态（优先级最高，压过 error）', () => {
    const { container } = render(<NavStatusFallback {...READY} isLoading isError />);
    expect(container.querySelector('.ant-spin')).toBeTruthy();
  });

  it('error：渲染「菜单加载失败」空态', () => {
    render(<NavStatusFallback {...READY} isError />);
    expect(screen.getByText('菜单加载失败')).toBeTruthy();
  });

  it('未登录：渲染「请先登录」', () => {
    render(<NavStatusFallback {...READY} isAuthenticated={false} />);
    expect(screen.getByText('请先登录')).toBeTruthy();
  });

  it('已登录无菜单：渲染「暂无可用菜单」', () => {
    render(<NavStatusFallback {...READY} hasMenus={false} />);
    expect(screen.getByText('暂无可用菜单')).toBeTruthy();
  });
});

describe('hasNavStatusFallback（兜底判定）', () => {
  it('任一未就绪态为真、全就绪为假（shell 据此切换 fallback 渲染区）', () => {
    expect(hasNavStatusFallback({ ...READY })).toBe(false);
    expect(hasNavStatusFallback({ ...READY, isLoading: true })).toBe(true);
    expect(hasNavStatusFallback({ ...READY, isError: true })).toBe(true);
    expect(hasNavStatusFallback({ ...READY, isAuthenticated: false })).toBe(true);
    expect(hasNavStatusFallback({ ...READY, hasMenus: false })).toBe(true);
  });
});
