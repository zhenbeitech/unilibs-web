import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassicSidebarShell, ConsoleShell, DualRailShell, StudioTopShell, SupabaseStudioShell, modernShells } from '../index';
import type { NavMenuNode } from '../index';

const HERE = dirname(fileURLToPath(import.meta.url));

const MENU: Array<NavMenuNode> = [
  { key: 'overview', label: '概览', section: '核心', children: [{ key: '/', label: '概览' }] },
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
          {
            key: 'dir-ext',
            label: '外部目录',
            children: [{ key: '/identity/ext/oidc', label: 'OIDC 连接' }],
          },
        ],
      },
    ],
  },
];

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('shadcn-patterns zero-AntD Base UI shells (Task 2)', () => {
  it('registers 4 modern shells and renders SupabaseStudioShell, ClassicSidebarShell, DualRailShell, and StudioTopShell with zero antd imports', () => {
    expect(modernShells.map((s) => s.mode)).toEqual(['supabase-studio', 'classic-sidebar', 'dual-rail', 'studio-top']);
    const pkg = readFileSync(resolve(HERE, '../../package.json'), 'utf8');
    expect(pkg).not.toContain('"antd"');

    const onActivate = vi.fn();
    const { container } = render(
      <ConsoleShell
        mode='supabase-studio'
        menu={MENU}
        brand={<span>UIAM</span>}
        activeKey='/identity/ext/oidc'
        onActivate={onActivate}
        collapsed={false}
        onCollapsedChange={vi.fn()}
        headerSlots={{ leading: <span>Default Org</span>, trailing: <span>⌘K</span> }}
        responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
        content={<div>Page Body</div>}
      />,
    );

    expect(container.querySelector('.console-sb-topbar')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'OIDC 连接' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('link', { name: '用户管理' }));
    expect(onActivate).toHaveBeenCalledWith('/identity/users');
  });

  it('preserves headerSlots.leading inside mobile ShellSheet drawer', () => {
    render(
      <SupabaseStudioShell
        menu={MENU}
        brand={<span>UIAM</span>}
        activeKey='/identity/users'
        onActivate={vi.fn()}
        collapsed={false}
        onCollapsedChange={vi.fn()}
        headerSlots={{ leading: <span>Org / Space</span> }}
        responsive={{ screenMode: 'mobile', overlayOpen: true, onOverlayOpenChange: vi.fn() }}
        content={<div>Body</div>}
      />,
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.querySelector('.console-sb-mobile-context')?.textContent).toContain('Org / Space');
  });

  it('auto-collapses expandable primary sidebar cleanly after clicking a link and leaving', () => {
    const onActivate = vi.fn();
    const { container } = render(
      <SupabaseStudioShell
        menu={MENU}
        brand={<span>UIAM</span>}
        activeKey='/'
        sidebarBehavior='expandable'
        onActivate={onActivate}
        collapsed={false}
        onCollapsedChange={vi.fn()}
        responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
        content={<div>Body</div>}
      />,
    );

    const aside = container.querySelector('[data-slot="shell-primary-sidebar"]') as HTMLElement;
    expect(aside.getAttribute('data-sidebar-open')).toBe('false');

    fireEvent.mouseEnter(aside);
    expect(aside.getAttribute('data-sidebar-open')).toBe('true');

    const link = screen.getByRole('link', { name: '身份中心' });
    fireEvent.focus(link);
    fireEvent.click(link);
    expect(onActivate).toHaveBeenCalledWith('/identity/users');

    fireEvent.mouseLeave(aside);
    expect(aside.getAttribute('data-sidebar-open')).toBe('false');
  });

  it('renders ClassicSidebarShell with grouped sections, nested accordion expand/collapse, and collapsed folder expand', () => {
    const onActivate = vi.fn();
    const onCollapsedChange = vi.fn();
    const sectionMenu: Array<NavMenuNode> = [
      { key: '/', label: '概览', section: '概览' },
      {
        key: 'identity',
        label: '身份中心',
        section: '身份与访问',
        children: [
          { key: '/identity/users', label: '用户管理' },
          {
            key: 'grp-dir',
            label: '外部目录',
            children: [{ key: '/identity/ext/oidc', label: 'OIDC 连接' }],
          },
        ],
      },
      {
        key: 'security',
        label: '安全合规',
        section: '安全与集成',
        children: [{ key: '/security/policies', label: '安全策略' }],
      },
    ];

    const { container, rerender } = render(
      <ClassicSidebarShell
        menu={sectionMenu}
        brand={<span>UIAM</span>}
        activeKey='/identity/ext/oidc'
        onActivate={onActivate}
        collapsed={false}
        onCollapsedChange={onCollapsedChange}
        breadcrumb={<span>面包屑</span>}
        responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
        content={<div>Classic Body</div>}
      />,
    );

    expect(container.querySelectorAll('.console-classic-section-title')).toHaveLength(3);
    expect(screen.getByText('身份与访问')).toBeTruthy();
    expect(screen.getByText('安全与集成')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'OIDC 连接' }).getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link', { name: '安全策略' })).toBeNull();

    // Expand collapsed sibling folder
    fireEvent.click(screen.getByRole('button', { name: /安全合规/ }));
    expect(screen.getByRole('link', { name: '安全策略' })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: '用户管理' }));
    expect(onActivate).toHaveBeenCalledWith('/identity/users');

    // Footer collapse toggle
    fireEvent.click(screen.getByRole('button', { name: '收起侧边栏' }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);

    // Collapsed mode: section dividers instead of headings; clicking folder opens flyout without auto-expanding
    onCollapsedChange.mockClear();
    onActivate.mockClear();
    rerender(
      <ClassicSidebarShell
        menu={sectionMenu}
        brand={<span>UIAM</span>}
        activeKey='/identity/ext/oidc'
        onActivate={onActivate}
        collapsed={true}
        onCollapsedChange={onCollapsedChange}
        responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
        content={<div>Classic Body</div>}
      />,
    );

    expect(container.querySelectorAll('.console-classic-section-title')).toHaveLength(0);
    expect(container.querySelectorAll('.console-classic-section-divider')).toHaveLength(2);
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();

    const identityTrigger = screen.getByRole('button', { name: '身份中心' });
    fireEvent.mouseEnter(identityTrigger);
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();

    fireEvent.click(identityTrigger);
    expect(onCollapsedChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'OIDC 连接' }).getAttribute('aria-current')).toBe('page');

    fireEvent.click(screen.getByRole('link', { name: '用户管理' }));
    expect(onActivate).toHaveBeenCalledWith('/identity/users');
    expect(onCollapsedChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();
  });

  it('opens click-only submenu flyout without expanding collapsed secondary panel on SupabaseStudioShell', () => {
    const onActivate = vi.fn();
    const onCollapsedChange = vi.fn();
    render(
      <SupabaseStudioShell
        menu={MENU}
        brand={<span>UIAM</span>}
        activeKey='/'
        onActivate={onActivate}
        collapsed={true}
        onCollapsedChange={onCollapsedChange}
        responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
        content={<div>Body</div>}
      />,
    );

    // Single-leaf module navigates directly without flyout
    fireEvent.click(screen.getByRole('link', { name: '概览' }));
    expect(onActivate).toHaveBeenCalledWith('/');
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();

    // Multi-child module: hover does NOT open flyout; click opens flyout without calling onCollapsedChange
    const identityBtn = screen.getByRole('button', { name: '身份中心' });
    fireEvent.mouseEnter(identityBtn);
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();

    fireEvent.click(identityBtn);
    expect(onCollapsedChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: '用户管理' }));
    expect(onActivate).toHaveBeenCalledWith('/identity/users');
    expect(onCollapsedChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();
  });

  it('opens click-only submenu flyout without expanding collapsed panel on DualRailShell and StudioTopShell', () => {
    for (const Shell of [DualRailShell, StudioTopShell]) {
      const onActivate = vi.fn();
      const onCollapsedChange = vi.fn();
      const { container, unmount } = render(
        <Shell
          menu={MENU}
          brand={<span>UIAM</span>}
          activeKey='/'
          onActivate={onActivate}
          collapsed={true}
          onCollapsedChange={onCollapsedChange}
          responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
          content={<div>Body</div>}
        />,
      );

      if (Shell === StudioTopShell) {
        expect(container.querySelector('.console-studio-row1 .console-domain-bar')).toBeTruthy();
        expect(container.querySelector('.console-studio-row2')).toBeNull();
      }

      const identityBtn = screen.getByRole('button', { name: '身份中心' });
      fireEvent.mouseEnter(identityBtn);
      expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();

      fireEvent.click(identityBtn);
      expect(onCollapsedChange).not.toHaveBeenCalled();
      expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeTruthy();

      fireEvent.click(screen.getByRole('link', { name: '用户管理' }));
      expect(onActivate).toHaveBeenCalledWith('/identity/users');
      expect(onCollapsedChange).not.toHaveBeenCalled();
      expect(document.querySelector('[data-slot="shell-flyout-content"]')).toBeNull();
      unmount();
    }
  });

  it('locks fixed contentWidth uniformly to 1280px across all shells and page containers', () => {
    const css = readFileSync(resolve(HERE, './shell.css'), 'utf8');
    expect(css).toContain('--console-content-width: 1280px;');
    expect(css).not.toContain('max-width: 1440px;\n}\n\nhtml[data-content-width=\'fluid\']');
    expect(css).not.toMatch(/html\[data-content-width='fixed'\][^}]*1440px/);
    expect(css).toContain(
      "html[data-content-width='fixed'] :is(.console-sb-scaffold, .console-classic-scaffold, .console-dual-content, .console-studio-canvas) :is([data-page-container], [data-slot='page-container'], [data-slot='table-page'], [data-slot='detail-page-shell']) {\n  max-width: none;\n}",
    );
  });
});
