// @vitest-environment jsdom
/** createBreadcrumb 工厂契约：轨迹构造（解析端口/UUID 跳过/末段纯文本）、双形态渲染与 mobile 收起。 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from '@tanstack/react-router';
import { afterEach, describe, expect, it } from 'vitest';

import { createBreadcrumb } from './breadcrumb';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积
afterEach(cleanup);

const LABELS: Record<string, string> = { tenant: '租户管理', users: '用户', edit: '编辑' };

function createFamily(screenMode = 'desktop', pathname = '/tenant/users') {
  return createBreadcrumb({
    useScreenMode: () => ({ screenMode }),
    resolveTitle: (path, segment) => LABELS[segment] ?? (path === '/tenant/settings' ? '租户设置' : undefined),
    useLocation: () => ({ pathname }),
  });
}

/** 带内存路由的渲染：splat 路由兜底使任意 to 均可解析，useLocation 返回初始路径 */
function renderWithRouter(ui: React.ReactElement, pathname: string) {
  const rootRoute = createRootRoute({ component: () => ui });
  const splatRoute = createRoute({ getParentRoute: () => rootRoute, path: '*', component: () => null });
  const router = createRouter({ routeTree: rootRoute.addChildren([splatRoute]), history: createMemoryHistory({ initialEntries: [pathname] }) });
  return render(<RouterProvider router={router} />);
}

describe('createBreadcrumb', () => {
  it('buildBreadcrumbItems：首页恒在、中间段可点击、末段纯文本', () => {
    const { buildBreadcrumbItems } = createFamily();
    const items = buildBreadcrumbItems('/tenant/users');
    expect(items).toHaveLength(3);
    expect(items[0]?.title).toEqual(expect.objectContaining({ props: expect.objectContaining({ to: '/' }) }));
    // 中间段为链接、末段为纯文本
    expect(items[1]?.title).toEqual(expect.objectContaining({ props: expect.objectContaining({ to: '/tenant' }) }));
    expect(items[2]?.title).toBe('用户');
  });

  it('resolveTitle 未命中回落原始段文本', () => {
    const { buildBreadcrumbItems } = createFamily();
    const items = buildBreadcrumbItems('/unknown-segment');
    expect(items[items.length - 1]?.title).toBe('unknown-segment');
  });

  it('UUID 资源段默认跳过，其动作段仍由词表翻译', () => {
    const { buildBreadcrumbItems } = createFamily();
    const items = buildBreadcrumbItems('/tenant/users/3f2504e0-4f89-11d3-9a0c-0305e82c3301/edit');
    const titles = items.map((item) => (typeof item?.title === 'string' ? item.title : 'link'));
    expect(titles).toEqual(['link', 'link', 'link', '编辑']);
  });

  it('skipUuidSegments=false 时资源 id 原样展示', () => {
    const family = createBreadcrumb({ useScreenMode: () => ({ screenMode: 'desktop' }), skipUuidSegments: false });
    const items = family.buildBreadcrumbItems('/tenant/3f2504e0-4f89-11d3-9a0c-0305e82c3301');
    expect(items).toHaveLength(3);
  });

  it('BreadcrumbNav 顶栏平铺渲染轨迹；mobile 不渲染', async () => {
    const { BreadcrumbNav } = createFamily();
    const { container } = renderWithRouter(<BreadcrumbNav />, '/tenant/users');
    // RouterProvider 首帧异步挂载，findBy 内建等待
    expect(await screen.findByText('用户')).toBeTruthy();
    expect(container.querySelector('.ant-breadcrumb')).toBeTruthy();

    const { BreadcrumbNav: MobileNav } = createFamily('mobile');
    const { container: mobileContainer } = renderWithRouter(<MobileNav />, '/tenant/users');
    await act(async () => {});
    expect(mobileContainer.querySelector('.ant-breadcrumb')).toBeNull();
  });

  it('ContentBreadcrumb 折叠芯片显示末段文案；mobile 不渲染', async () => {
    const { ContentBreadcrumb } = createFamily();
    renderWithRouter(<ContentBreadcrumb />, '/tenant/users');
    expect(await screen.findByRole('button')).toBeTruthy();
    expect(screen.getByText('用户')).toBeTruthy();

    const { ContentBreadcrumb: MobileCrumb } = createFamily('mobile');
    const { container } = renderWithRouter(<MobileCrumb />, '/tenant/users');
    await act(async () => {});
    expect(container.querySelector('button')).toBeNull();
  });
});
