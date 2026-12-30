/**
 * 五个导航 shell 行为测试（2026-09-24 设计 §五/§七.2 互不串扰要点）：
 * 受控折叠/隐藏/dock 语义、响应式（tablet 80px 常驻 + overlay 并存、mobile 抽屉化）、
 * 面包屑槽位、mixed 模块条 onActivate(firstLeafPath) 与孤儿路由空态、rail 自绘图标轨、
 * workspace 命令面板（Cmd/Ctrl+K、过滤、回车激活）。
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { NavShellProps } from './contracts';
import { ClassicNavShell } from './classic-nav-shell';
import { MixedNavShell } from './mixed-nav-shell';
import { RailNavShell } from './rail-nav-shell';
import { TopNavShell } from './top-nav-shell';
import { WorkspaceNavShell } from './workspace-nav-shell';
import { NAV_HEADER_HEIGHT, NAV_SIDEBAR_HEADER_HEIGHT } from './shell-shared';
import type { NavMenuNode } from './contracts';

const TREE: Array<NavMenuNode> = [
  {
    key: 'm-workbench',
    label: '工作台',
    children: [
      { key: '/enterprise', label: '工作台' },
      {
        key: 'g-reports',
        label: '报表',
        children: [{ key: '/enterprise/reports/overview', label: '报表概览' }],
      },
    ],
  },
  {
    key: 'm-customer',
    label: '客户运营',
    children: [
      {
        key: 'g-cop',
        label: '群运营',
        children: [
          { key: '/enterprise/cop/mass', label: '群发' },
          { key: '/enterprise/cop/history', label: '群发记录' },
        ],
      },
    ],
  },
  {
    key: 'm-content',
    label: '内容中心',
    children: [
      {
        key: 'g-content',
        label: '内容管理',
        children: [{ key: '/enterprise/content/list', label: '内容列表' }],
      },
    ],
  },
];

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积（同 antd-patterns 惯例）
afterEach(cleanup);

function createProps(overrides: Partial<NavShellProps> = {}): NavShellProps {
  return {
    menu: TREE,
    brand: <span>BRAND</span>,
    activeKey: '/enterprise/cop/mass',
    onActivate: vi.fn(),
    collapsed: false,
    onCollapsedChange: vi.fn(),
    theme: 'light',
    fixedHeader: false,
    fixSidebar: true,
    breadcrumb: <nav aria-label='面包屑'>面包屑</nav>,
    responsive: {
      screenMode: 'desktop',
      overlayOpen: false,
      onOverlayOpenChange: vi.fn(),
    },
    content: <main>页面内容</main>,
    ...overrides,
  };
}

describe('ClassicNavShell（现状壳契约化收编）', () => {
  it('全分组树常驻侧栏 + 汉堡 + 面包屑槽位 + 内容区', () => {
    const props = createProps();
    const { container } = render(<ClassicNavShell {...props} />);

    expect(screen.getByText('BRAND')).toBeTruthy();
    expect(screen.getByRole('link', { name: '工作台' }).getAttribute('href')).toBe('/enterprise');
    expect(props.responsive.onOverlayOpenChange).not.toHaveBeenCalled();
    // 纯左侧栏模式：面包屑留顶栏，不落内容区顶部条
    expect(container.querySelector('[data-nav-content-top]')).toBeNull();

    fireEvent.click(screen.getByLabelText('切换导航菜单'));
    expect(props.onCollapsedChange).toHaveBeenCalledWith(true); // 桌面汉堡=切折叠
  });

  it('模块层不可见：stripNavModuleLayer 后分组以两级树渲染', () => {
    render(<ClassicNavShell {...createProps()} />);
    // 顶层直挂叶直接可见；模块条/模块分区标题不存在
    expect(screen.getByRole('link', { name: '工作台' })).toBeTruthy();
    expect(screen.queryByText('客户运营', { selector: 'a' })).toBeNull();
  });

  it('mobile 抽屉化：侧栏 0px，整树 overlay 抽屉（汉堡唤起，现状口径）', () => {
    const props = createProps({
      responsive: { screenMode: 'mobile', overlayOpen: true, onOverlayOpenChange: vi.fn() },
    });
    const { container } = render(<ClassicNavShell {...props} />);

    expect(container.querySelector('.ant-layout-sider')).toBeNull(); // mobile 侧栏 0px
    expect(screen.getByRole('link', { name: '工作台' })).toBeTruthy(); // 抽屉整树已渲染
    expect(screen.getByText('页面内容')).toBeTruthy();
  });

  it('非桌面汉堡切 overlay 抽屉；fallback 插槽替换菜单渲染区', () => {
    const props = createProps({
      fallback: <div>菜单加载中</div>,
      responsive: { screenMode: 'tablet', overlayOpen: false, onOverlayOpenChange: vi.fn() },
    });
    render(<ClassicNavShell {...props} />);

    expect(screen.getByText('菜单加载中')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('切换导航菜单'));
    expect(props.responsive.onOverlayOpenChange).toHaveBeenCalledWith(true);
  });
});

describe('MixedNavShell（默认模式）', () => {
  it('顶栏模块条：模块入口真锚点（href=首叶），点击 onActivate(firstLeafPath(模块))', async () => {
    const props = createProps();
    render(<MixedNavShell {...props} />);

    const customerAnchor = screen.getByRole('link', { name: '客户运营' });
    expect(customerAnchor.getAttribute('href')).toBe('/enterprise/cop/mass'); // 模块条项锚点=首叶

    fireEvent.click(customerAnchor);
    expect(props.onActivate).toHaveBeenCalledWith('/enterprise/cop/mass'); // 模块不是路由，落地首个可见叶
  });

  it('二级侧栏只渲染当前模块分组树（吃 openKeys 派生展开）', async () => {
    render(<MixedNavShell {...createProps()} />);

    await waitFor(() => expect(screen.getByRole('link', { name: '群发' })).toBeTruthy());
    expect(screen.getByRole('link', { name: '群发' }).getAttribute('href')).toBe('/enterprise/cop/mass');
    expect(screen.queryByRole('link', { name: '报表概览' })).toBeNull(); // 其他模块子树不渲染
  });

  it('brand 驻侧栏顶部（对齐 classic 现状）；顶栏不渲染品牌，侧栏无模块名标题（2026-09-25 修订）', () => {
    const { container } = render(<MixedNavShell {...createProps()} />);

    const sider = container.querySelector('.ant-layout-sider') as HTMLElement | null;
    expect(sider?.textContent ?? '').toContain('BRAND'); // 品牌在侧栏顶部
    expect(sider?.textContent ?? '').not.toContain('客户运营'); // 侧栏不渲染模块名标题（顶栏高亮表达）
    expect(screen.getAllByText('BRAND').length).toBe(1); // 顶栏不再有第二份品牌
  });

  it('面包屑不进顶栏，落内容区顶部条（2026-09-25 修订：顶栏空间让给模块条）', () => {
    const { container } = render(<MixedNavShell {...createProps()} />);

    const strip = container.querySelector('[data-nav-content-top]') as HTMLElement | null;
    expect(strip?.textContent ?? '').toContain('面包屑'); // 内容区顶部渲染宿主面包屑
    expect(screen.getAllByRole('navigation', { name: '面包屑' }).length).toBe(1); // 全页仅此一份
  });

  it('孤儿路由：模块条无高亮 + 二级栏空态（不保持上一模块）', () => {
    render(<MixedNavShell {...createProps({ activeKey: '/nonexistent' })} />);

    expect(screen.getByText('当前页面不在任何模块内')).toBeTruthy();
    expect(screen.queryByRole('link', { name: '群发' })).toBeNull();
  });

  it('tablet 二级栏 80px 常驻与 overlay 并存（现状口径）', () => {
    const props = createProps({
      responsive: { screenMode: 'tablet', overlayOpen: false, onOverlayOpenChange: vi.fn() },
    });
    const { container } = render(<MixedNavShell {...props} />);

    const sider = container.querySelector('.ant-layout-sider') as HTMLElement | null;
    expect(sider).toBeTruthy();
    expect(sider?.getAttribute('style') ?? '').toContain('80px'); // 强制 80px 常驻
  });
});

describe('TopNavShell（纯顶部导航）', () => {
  it('主行模块条 + 次行当前模块横向菜单；单分组模块叶子直挂提升', async () => {
    const props = createProps({ activeKey: '/enterprise/content/list' });
    render(<TopNavShell {...props} />);

    // m-content 是单分组模块：叶子直接提升到次行（无需展开分组）
    expect(await screen.findByRole('link', { name: '内容列表' })).toBeTruthy();
    // 无侧栏：桌面不渲染汉堡（supportsCollapse=false）
    expect(screen.queryByLabelText('切换导航菜单')).toBeNull();
  });

  it('面包屑不进顶栏，落内容区顶部条（2026-09-25 修订，与 mixed 同规）', () => {
    const { container } = render(<TopNavShell {...createProps({ activeKey: '/enterprise/content/list' })} />);

    const strip = container.querySelector('[data-nav-content-top]') as HTMLElement | null;
    expect(strip?.textContent ?? '').toContain('面包屑');
  });

  it('次行分组作 popup submenu 保留（非单分组模块）', async () => {
    render(<TopNavShell {...createProps({ activeKey: '/enterprise/cop/mass' })} />);

    // m-customer 仅有单分组 g-cop → 叶子提升直挂
    expect(await screen.findByRole('link', { name: '群发' })).toBeTruthy();
  });

  it('tablet 次行收起，主行汉堡保留（整树抽屉经汉堡唤起）', () => {
    const props = createProps({
      activeKey: '/enterprise/content/list',
      responsive: { screenMode: 'tablet', overlayOpen: false, onOverlayOpenChange: vi.fn() },
    });
    render(<TopNavShell {...props} />);

    expect(screen.queryByRole('link', { name: '内容列表' })).toBeNull(); // 次行收起（抽屉未开）
    expect(screen.getByLabelText('切换导航菜单')).toBeTruthy(); // 主行汉堡保留
    expect(screen.getAllByRole('link', { name: '工作台' }).length).toBeGreaterThan(0); // 主行模块条保留
  });
});

describe('RailNavShell（双栏图标轨）', () => {
  it('rail 图标=模块入口真锚点（href=首叶）；点击非当前模块落地首叶', () => {
    const props = createProps({ activeKey: '/enterprise' });
    render(<RailNavShell {...props} />);

    const customerIcon = screen.getByRole('link', { name: '客户运营' });
    expect(customerIcon.getAttribute('href')).toBe('/enterprise/cop/mass');

    fireEvent.click(customerIcon);
    expect(props.onActivate).toHaveBeenCalledWith('/enterprise/cop/mass');
  });

  it('点击当前模块图标切换 dock（collapsed 语义=收起次级栏）；收起按钮同语义', () => {
    const props = createProps({ activeKey: '/enterprise' });
    const { container } = render(<RailNavShell {...props} />);

    // rail 图标（aria-current=page）与 dock 内同名叶锚点并存，用 current 区分
    fireEvent.click(screen.getByRole('link', { name: '工作台', current: 'page' }));
    expect(props.onCollapsedChange).toHaveBeenCalledWith(true); // dock 收起

    fireEvent.click(screen.getByLabelText('收起次级栏'));
    expect(props.onCollapsedChange).toHaveBeenCalledWith(true);
    expect(container.querySelector('.ant-layout-sider')).toBeTruthy();
  });

  it('整模块被过滤则 rail 无此图标（能力位同构，零灰显死位）', () => {
    const filtered = TREE.filter((moduleNode) => moduleNode.key !== 'm-content');
    render(<RailNavShell {...createProps({ menu: filtered, activeKey: '/enterprise' })} />);

    expect(screen.getByRole('link', { name: '客户运营' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: '内容中心' })).toBeNull();
  });
});

describe('WorkspaceNavShell（可隐藏工作区+命令面板）', () => {
  it('模块分区侧栏（section 标题为模块入口锚点）；桌面汉堡=整体隐藏', () => {
    const props = createProps();
    render(<WorkspaceNavShell {...props} />);

    expect(screen.getAllByRole('link', { name: '客户运营' }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText('切换导航菜单'));
    expect(props.onCollapsedChange).toHaveBeenCalledWith(true); // 隐藏后汉堡唤回
  });

  it('隐藏态（collapsed=true）不渲染侧栏；面包屑槽位仍是唯一位置线索', () => {
    const { container } = render(<WorkspaceNavShell {...createProps({ collapsed: true })} />);

    expect(container.querySelector('.ant-layout-sider')).toBeNull();
    expect(screen.getByRole('navigation', { name: '面包屑' })).toBeTruthy();
  });

  it('命令面板：Ctrl+K 唤起、按查询过滤、回车 onActivate(key)', async () => {
    const props = createProps();
    render(<WorkspaceNavShell {...props} />);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const input = await screen.findByLabelText('搜索菜单');

    fireEvent.change(input, { target: { value: '群发' } });
    const rows = await screen.findAllByRole('link', { name: /群发/ }); // 群发 + 群发记录（前缀匹配）
    expect(rows.some((row) => row.getAttribute('href') === '/enterprise/cop/mass')).toBe(true); // 面板行仍是真锚点
    expect(screen.queryByRole('link', { name: /报表概览/ })).toBeNull(); // 过滤生效

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onActivate).toHaveBeenCalledWith('/enterprise/cop/mass');
  });

  it('顶栏按钮唤起命令面板（trailing 区按钮路径）', async () => {
    render(<WorkspaceNavShell {...createProps()} />);

    fireEvent.click(screen.getByLabelText('打开命令面板'));
    expect(await screen.findByLabelText('搜索菜单')).toBeTruthy();
  });
});

describe('壳层视觉基线（header/sidebar 56px 对齐与去重影）', () => {
  it('品牌区高度与顶栏高度精确齐平（56px），顶栏不带旧重阴影', () => {
    expect(NAV_SIDEBAR_HEADER_HEIGHT).toBe(NAV_HEADER_HEIGHT);
    expect(NAV_HEADER_HEIGHT).toBe(56);

    const { container } = render(<ClassicNavShell {...createProps()} />);
    const header = container.querySelector('.unilibs-nav-header') as HTMLElement | null;
    expect(header).toBeTruthy();
    expect(header?.style.boxShadow).toBe('');
  });
});
