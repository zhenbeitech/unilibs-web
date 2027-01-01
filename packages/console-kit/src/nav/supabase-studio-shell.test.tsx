import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNavScrollMode } from '@zhenbei/unilibs-antd-ui';
import type { NavMenuNode } from './contracts';
import { ConsoleShell, modernShells } from './console-shell';
import { SupabaseStudioShell, type SupabaseStudioShellProps } from './supabase-studio-shell';

const MULTI_LEVEL_MENU: Array<NavMenuNode> = [
  {
    key: 'overview',
    label: '概览',
    section: '核心',
    children: [{ key: '/', label: '概览' }],
  },
  {
    key: 'identity',
    label: '身份中心',
    section: '核心',
    children: [
      {
        key: 'grp-dir',
        label: '目录与成员',
        children: [
          { key: '/identity/users', label: '用户管理' },
          { key: '/identity/groups', label: '用户组' },
        ],
      },
      {
        key: 'grp-advanced',
        label: '高级目录',
        children: [
          {
            key: 'dir-external',
            label: '外部连接器',
            children: [
              { key: '/identity/sources/oidc', label: 'OIDC 身份源' },
              { key: '/identity/sources/ldap', label: 'LDAP 目录' },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'system',
    label: '系统设置',
    section: '平台与运维',
    children: [
      {
        key: 'grp-ops',
        label: '平台运维',
        children: Array.from({ length: 12 }, (_, idx) => ({
          key: `/system/item-${idx + 1}`,
          label: `系统项 ${idx + 1}`,
        })),
      },
    ],
  },
];

function ScrollModeProbe() {
  const scrollMode = useNavScrollMode();
  return <div data-testid='scroll-mode'>{scrollMode}</div>;
}

function createProps(overrides: Partial<SupabaseStudioShellProps> = {}): SupabaseStudioShellProps {
  return {
    menu: MULTI_LEVEL_MENU,
    brand: <span>UIAM</span>,
    activeKey: '/identity/users',
    onActivate: vi.fn(),
    collapsed: false,
    onCollapsedChange: vi.fn(),
    theme: 'dark',
    fixedHeader: true,
    fixSidebar: true,
    headerSlots: {
      leading: <span data-testid='ctx-switcher'>Default Org / main</span>,
      trailing: <span data-testid='header-trailing'>Search ⌘K</span>,
    },
    responsive: {
      screenMode: 'desktop',
      overlayOpen: false,
      onOverlayOpenChange: vi.fn(),
    },
    content: <ScrollModeProbe />,
    ...overrides,
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(cleanup);

describe('SupabaseStudioShell', () => {
  it('registers supabase-studio first in modernShells and renders via ConsoleShell with page scroll mode', () => {
    expect(modernShells[0]).toEqual({ mode: 'supabase-studio', label: 'Supabase 工作台' });

    const { container } = render(<ConsoleShell mode='supabase-studio' {...createProps()} />);
    expect(container.querySelector('.console-shell-root')?.getAttribute('data-shell-mode')).toBe('supabase-studio');
    expect(container.querySelector('.console-sb-topbar')).toBeTruthy();
    expect(container.querySelector('.console-sb-primary')).toBeTruthy();
    expect(container.querySelector('.console-sb-secondary')).toBeTruthy();
    expect(container.querySelector('.console-sb-scaffold')).toBeTruthy();
    expect(screen.getByTestId('ctx-switcher')).toBeTruthy();
    expect(screen.getByTestId('header-trailing')).toBeTruthy();
    expect(screen.getByTestId('scroll-mode').textContent).toBe('page');
  });

  it('supports 3-state Level-1 sidebar behavior (expanded / collapsed / expandable) with persistence and section dividers', () => {
    const { container } = render(<SupabaseStudioShell {...createProps()} />);
    const primary = container.querySelector('.console-sb-primary')!;
    expect(primary.getAttribute('data-sidebar-behavior')).toBe('expanded');
    expect(primary.getAttribute('data-sidebar-open')).toBe('true');
    // Section changes from 核心 to 平台与运维 -> divider rendered
    expect(container.querySelectorAll('.console-sb-primary-divider').length).toBe(1);

    // Switch via bottom-left dropdown to collapsed and verify localStorage persistence
    fireEvent.click(screen.getByLabelText('侧栏显示模式'));
    fireEvent.click(screen.getByText('折叠'));
    expect(primary.getAttribute('data-sidebar-behavior')).toBe('collapsed');
    expect(primary.getAttribute('data-sidebar-open')).toBe('false');
    expect(window.localStorage.getItem('unilibs.supabase.sidebarBehavior')).toBe('collapsed');

    // Switch to expandable: collapsed at rest, opens on hover, closes on leave
    cleanup();
    const expandableRender = render(<SupabaseStudioShell {...createProps({ sidebarBehavior: 'expandable' })} />);
    const primaryExpandable = expandableRender.container.querySelector('.console-sb-primary')!;
    expect(primaryExpandable.getAttribute('data-sidebar-open')).toBe('false');
    fireEvent.mouseEnter(primaryExpandable);
    expect(primaryExpandable.getAttribute('data-sidebar-open')).toBe('true');
    fireEvent.mouseLeave(primaryExpandable);
    expect(primaryExpandable.getAttribute('data-sidebar-open')).toBe('false');
  });

  it('renders 2-level group headers with dividers, auto-expands active 3-level nested folder, and supports manual toggle', () => {
    const { container } = render(<SupabaseStudioShell {...createProps({ activeKey: '/identity/sources/oidc' })} />);

    // 2-level section headers + horizontal divider between groups
    const titles = Array.from(container.querySelectorAll('.console-sb-group-title')).map((el) => el.textContent);
    expect(titles).toEqual(['目录与成员', '高级目录']);
    expect(container.querySelectorAll('.console-sb-group-divider').length).toBe(1);

    // Active 3-level nested directory is auto-expanded so active leaf is visible
    const activeLink = screen.getByRole('link', { name: 'OIDC 身份源' });
    expect(activeLink.getAttribute('aria-current')).toBe('page');

    // Clicking the 3-level directory toggle collapses its children
    const folderBtn = screen.getByRole('button', { name: '外部连接器' });
    fireEvent.click(folderBtn);
    expect(screen.queryByRole('link', { name: 'OIDC 身份源' })).toBeNull();
    fireEvent.click(folderBtn);
    expect(screen.getByRole('link', { name: 'OIDC 身份源' })).toBeTruthy();
  });

  it('hides secondary panel on single-leaf domain and honors collapsed prop', () => {
    const { container } = render(<SupabaseStudioShell {...createProps({ activeKey: '/' })} />);
    expect(container.querySelector('.console-sb-secondary')).toBeNull();

    cleanup();
    const onCollapsedChange = vi.fn();
    const collapsedView = render(<SupabaseStudioShell {...createProps({ activeKey: '/identity/users', collapsed: true, onCollapsedChange })} />);
    expect(collapsedView.container.querySelector('.console-sb-secondary')).toBeNull();
    fireEvent.click(screen.getByLabelText('展开子菜单'));
    expect(onCollapsedChange).toHaveBeenCalledWith(false);
  });

  it('renders inline menu filter only when domain leaf count >= 10 and filters matches cleanly', () => {
    const shortView = render(<SupabaseStudioShell {...createProps({ activeKey: '/identity/users' })} />);
    expect(shortView.queryByPlaceholderText('筛选菜单...')).toBeNull();

    cleanup();
    render(<SupabaseStudioShell {...createProps({ activeKey: '/system/item-1' })} />);
    const input = screen.getByPlaceholderText('筛选菜单...');
    fireEvent.change(input, { target: { value: '系统项 11' } });
    expect(screen.getByRole('link', { name: '系统项 11' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: '系统项 2' })).toBeNull();

    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByRole('link', { name: '系统项 2' })).toBeTruthy();
  });

  it('uses mobile drawer when screenMode is mobile', () => {
    const onOverlayOpenChange = vi.fn();
    const { container } = render(
      <SupabaseStudioShell
        {...createProps({
          responsive: { screenMode: 'mobile', overlayOpen: true, onOverlayOpenChange },
        })}
      />,
    );
    expect(container.querySelector('.console-sb-primary')).toBeNull();
    expect(container.querySelector('.console-sb-secondary')).toBeNull();
    expect(screen.getByRole('link', { name: '用户管理' })).toBeTruthy();
    // C2: Mobile drawer preserves headerSlots.leading context switchers
    const drawerCtx = document.querySelector('.console-sb-mobile-context');
    expect(drawerCtx?.textContent).toContain('Default Org / main');
  });

  it('auto-expands 3-level ancestor folder on prefix sub-routes and after returning from manual collapse (I1)', () => {
    const { rerender } = render(<SupabaseStudioShell {...createProps({ activeKey: '/identity/sources/oidc/detail-42' })} />);
    expect(screen.getByRole('link', { name: 'OIDC 身份源' }).getAttribute('aria-current')).toBe('page');

    // Manually collapse the folder
    fireEvent.click(screen.getByRole('button', { name: '外部连接器' }));
    expect(screen.queryByRole('link', { name: 'OIDC 身份源' })).toBeNull();

    // Navigate away and then back into the folder -> must auto-expand again
    rerender(<SupabaseStudioShell {...createProps({ activeKey: '/identity/users' })} />);
    rerender(<SupabaseStudioShell {...createProps({ activeKey: '/identity/sources/ldap' })} />);
    expect(screen.getByRole('link', { name: 'LDAP 目录' }).getAttribute('aria-current')).toBe('page');
  });

  it('keeps expandable sidebar open while mode dropdown is open or keyboard focus is inside (I3)', () => {
    const { container } = render(<SupabaseStudioShell {...createProps({ sidebarBehavior: 'expandable' })} />);
    const primary = container.querySelector('.console-sb-primary')!;
    expect(primary.getAttribute('data-sidebar-open')).toBe('false');

    // Keyboard focus inside primary sidebar expands it; blur outside closes it
    const firstLink = container.querySelector('.console-sb-primary-item')!;
    fireEvent.focus(firstLink);
    expect(primary.getAttribute('data-sidebar-open')).toBe('true');
    fireEvent.blur(primary, { relatedTarget: document.body });
    expect(primary.getAttribute('data-sidebar-open')).toBe('false');

    // Opening dropdown keeps sidebar open even after mouseLeave
    fireEvent.mouseEnter(primary);
    fireEvent.click(screen.getByLabelText('侧栏显示模式'));
    fireEvent.mouseLeave(primary);
    expect(primary.getAttribute('data-sidebar-open')).toBe('true');
  });
});
