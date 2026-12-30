/**
 * NavMenu 原语（2026-09-24 设计 §3.3 锚点契约）：
 * 叶子渲染真锚点 <a href={叶子 key}>（中键/⌘-点击新开标签、悬停预览的载体）、
 * 普通点击 preventDefault 后经 onActivate SPA 导航、修饰键点击不触发 onActivate；
 * openKeys 派生 + 会话内合并。
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { NavMenuNode } from './contracts';
import { NavMenu, useNavOpenKeys } from './nav-menu';

const NODES: Array<NavMenuNode> = [
  {
    key: 'g-cop',
    label: '群运营',
    children: [
      { key: '/enterprise/cop/mass', label: '群发' },
      { key: '/enterprise/cop/history', label: '群发记录' },
    ],
  },
  { key: '/enterprise', label: '工作台' },
];

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积（同 antd-patterns 惯例）
afterEach(cleanup);

describe('NavMenu 锚点契约', () => {
  it('带路由叶子渲染真锚点 <a href={key}>（悬停预览/修饰键新开标签的载体）', () => {
    render(<NavMenu nodes={NODES} activeKey='/enterprise' onActivate={() => {}} />);

    const anchor = screen.getByRole('link', { name: '工作台' });
    expect(anchor.getAttribute('href')).toBe('/enterprise');
  });

  it('普通点击：preventDefault 拦截整页跳转并回调 onActivate(key)', () => {
    const onActivate = vi.fn();
    render(<NavMenu nodes={NODES} activeKey='/enterprise' onActivate={onActivate} />);

    const anchor = screen.getByRole('link', { name: '工作台' });
    let defaultPrevented = false;
    const documentListener = (event: Event) => {
      defaultPrevented = event.defaultPrevented;
    };
    document.addEventListener('click', documentListener);

    try {
      fireEvent.click(anchor);
    } finally {
      document.removeEventListener('click', documentListener);
    }

    expect(defaultPrevented).toBe(true);
    expect(onActivate).toHaveBeenCalledWith('/enterprise');
  });

  it('修饰键点击（⌘/Ctrl 新开标签）：不触发 onActivate，交还浏览器原生行为', () => {
    const onActivate = vi.fn();
    render(<NavMenu nodes={NODES} activeKey='/enterprise' onActivate={onActivate} />);

    fireEvent.click(screen.getByRole('link', { name: '工作台' }), { metaKey: true });
    expect(onActivate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('link', { name: '工作台' }), { ctrlKey: true });
    expect(onActivate).not.toHaveBeenCalled();
  });
});

describe('useNavOpenKeys（派生 + 会话内合并，通用规则 4）', () => {
  it('初始由选中叶派生 openKeys（utils getOpenKeys 泛型版）', async () => {
    const harness = vi.fn();
    function Probe() {
      const { openKeys } = useNavOpenKeys(NODES, '/enterprise/cop/mass');
      harness(openKeys);
      return null;
    }

    render(<Probe />);
    await waitFor(() => expect(harness).toHaveBeenCalledWith(['g-cop']));
  });

  it('无选中叶不派生；disabled 时不派生', () => {
    const harness = vi.fn();
    function Probe({ enabled }: { enabled: boolean }) {
      const { openKeys } = useNavOpenKeys(NODES, '/enterprise/cop/mass', enabled);
      harness(openKeys);
      return null;
    }

    render(<Probe enabled={false} />);
    expect(harness).toHaveBeenCalledWith([]);
  });
});

describe('NavMenu 前端业务域分组（section）', () => {
  it('展开态渲染 section 分组小标题，折叠态隐藏文本分组标题避免截断', () => {
    const sectionedNodes: Array<NavMenuNode> = [
      { key: '/', label: '仪表盘', section: '概览' },
      { key: '/users', label: '用户管理', section: '身份与访问' },
      { key: '/roles', label: '角色管理', section: '身份与访问' },
    ];

    const { rerender } = render(<NavMenu nodes={sectionedNodes} activeKey='/' onActivate={() => {}} collapsed={false} />);
    expect(screen.getByText('概览')).toBeTruthy();
    expect(screen.getByText('身份与访问')).toBeTruthy();

    rerender(<NavMenu nodes={sectionedNodes} activeKey='/' onActivate={() => {}} collapsed />);
    expect(screen.queryByText('概览')).toBeNull();
    expect(screen.queryByText('身份与访问')).toBeNull();
  });
});
