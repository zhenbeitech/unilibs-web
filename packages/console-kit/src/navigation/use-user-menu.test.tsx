import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MenuState } from '@zhenbei/unilibs-react-runtime';
import { SessionPortProvider } from '@zhenbei/unilibs-react-runtime';
import type { UserSessionPort } from '@zhenbei/unilibs-react-runtime';
import type { Menu } from '@zhenbei/unilibs-react-runtime';
import { useUserMenu } from './use-user-menu';

const MENUS: Array<Menu> = [
  { id: 'dir-settings', parentId: null, label: '系统设置', type: 1, order: 1, state: MenuState.Enabled },
  {
    id: 'leaf-custom-fields',
    parentId: 'dir-settings',
    label: '自定义字段',
    type: 1,
    order: 1,
    router: '/enterprise/settings/custom-fields',
    state: MenuState.Enabled,
  },
];

const SESSION: UserSessionPort = {
  user: null,
  permissions: [],
  menus: MENUS,
  isAuthenticated: true,
  isLoading: false,
  isError: false,
  hasAccessToken: true,
};

function Wrapper({ children }: { children: React.ReactNode }) {
  return <SessionPortProvider value={SESSION}>{children}</SessionPortProvider>;
}

describe('useUserMenu', () => {
  it('投影出父目录与叶子链接两层菜单', () => {
    const { result } = renderHook(() => useUserMenu(), { wrapper: Wrapper });

    expect(result.current.items).toHaveLength(1);
    const directory = result.current.items[0] as { children?: unknown[] };
    expect(directory.children).toHaveLength(1);
  });

  it('items 引用跨重渲染保持稳定（宿主 sidebar 的 openKeys effect 以 items 为依赖）', () => {
    const { result, rerender } = renderHook(() => useUserMenu(), { wrapper: Wrapper });

    const first = result.current.items;
    rerender();

    expect(result.current.items).toBe(first);
  });
});
