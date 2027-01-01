import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ShellCollapsible,
  ShellCollapsibleContent,
  ShellCollapsibleTrigger,
  ShellDropdownMenu,
  ShellDropdownMenuContent,
  ShellDropdownMenuGroup,
  ShellDropdownMenuLabel,
  ShellDropdownMenuRadioGroup,
  ShellDropdownMenuRadioItem,
  ShellDropdownMenuSeparator,
  ShellDropdownMenuTrigger,
  ShellMobileNavTree,
  ShellSheet,
  ShellTooltip,
  ShellTooltipProvider,
} from './shell-primitives';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(cleanup);

describe('Base UI + shadcn standardized shell primitives', () => {
  it('enforces zero antd imports across primitives, SupabaseStudioShell, and ConsoleShell', () => {
    const files = [
      resolve(HERE, './shell-primitives.tsx'),
      resolve(HERE, '../supabase-studio-shell.tsx'),
      resolve(HERE, '../console-shell.tsx'),
    ];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      expect(source, `${file} must not import from 'antd'`).not.toMatch(/from\s+['"]antd['"]/);
      expect(source, `${file} must not import AntD NavMenu/NavOverlayDrawer`).not.toMatch(/NavOverlayDrawer|NavMenu\b|NavHamburgerButton/);
    }
  });

  it('renders Base UI ShellDropdownMenu with RadioGroup selection and onOpenChange', () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <ShellDropdownMenu onOpenChange={onOpenChange}>
        <ShellDropdownMenuTrigger render={<button type='button'>侧栏模式</button>} />
        <ShellDropdownMenuContent>
          <ShellDropdownMenuGroup>
            <ShellDropdownMenuLabel>侧栏控制</ShellDropdownMenuLabel>
            <ShellDropdownMenuSeparator />
            <ShellDropdownMenuRadioGroup value='expanded' onValueChange={onValueChange}>
              <ShellDropdownMenuRadioItem value='expanded'>展开</ShellDropdownMenuRadioItem>
              <ShellDropdownMenuRadioItem value='collapsed'>折叠</ShellDropdownMenuRadioItem>
              <ShellDropdownMenuRadioItem value='expandable'>悬停展开</ShellDropdownMenuRadioItem>
            </ShellDropdownMenuRadioGroup>
          </ShellDropdownMenuGroup>
        </ShellDropdownMenuContent>
      </ShellDropdownMenu>,
    );

    fireEvent.click(screen.getByRole('button', { name: '侧栏模式' }));
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByText('侧栏控制')).toBeTruthy();

    fireEvent.click(screen.getByRole('menuitemradio', { name: '折叠' }));
    expect(onValueChange).toHaveBeenCalledWith('collapsed', expect.anything());
  });

  it('renders Base UI ShellSheet dialog with accessible close action', () => {
    const onOpenChange = vi.fn();
    render(
      <ShellSheet open={true} onOpenChange={onOpenChange} brand={<span>UIAM</span>}>
        <div>Drawer Body</div>
      </ShellSheet>,
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Drawer Body')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '关闭导航菜单' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('toggles Base UI ShellCollapsible panel and expands active multi-level mobile nav branch', () => {
    const onActivate = vi.fn();
    render(
      <ShellTooltipProvider>
        <ShellTooltip title='提示'>
          <button type='button'>触发器</button>
        </ShellTooltip>
        <ShellCollapsible defaultOpen={false}>
          <ShellCollapsibleTrigger>折叠区块</ShellCollapsibleTrigger>
          <ShellCollapsibleContent>内部内容</ShellCollapsibleContent>
        </ShellCollapsible>
        <ShellMobileNavTree
          activeKey='/identity/sso/oidc'
          onActivate={onActivate}
          nodes={[
            {
              key: 'identity',
              label: '身份中心',
              children: [
                {
                  key: 'dir-sso',
                  label: 'SSO 协议',
                  children: [
                    { key: '/identity/sso/oidc', label: 'OIDC 连接' },
                    { key: '/identity/sso/saml', label: 'SAML 连接' },
                  ],
                },
              ],
            },
          ]}
        />
      </ShellTooltipProvider>,
    );

    expect(screen.queryByText('内部内容')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '折叠区块' }));
    expect(screen.getByText('内部内容')).toBeTruthy();

    const activeLink = screen.getByRole('link', { name: 'OIDC 连接' });
    expect(activeLink.getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('link', { name: 'SAML 连接' }));
    expect(onActivate).toHaveBeenCalledWith('/identity/sso/saml');
  });
});
