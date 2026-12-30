import { describe, expect, it } from 'vitest';

import { buildMenuTree } from './menu-tree';
import { MenuState, MenuType } from '@zhenbei/unilibs-react-runtime';
import type { Menu } from '@zhenbei/unilibs-react-runtime';

function menu(partial: Partial<Menu> & Pick<Menu, 'id' | 'label' | 'order'>): Menu {
  return { type: MenuType.Menu, state: MenuState.Enabled, ...partial } as Menu;
}

const fixtures: Array<Menu> = [
  menu({ id: '1', label: '工作台', order: 0, type: MenuType.Menu, router: '/workspace' }),
  menu({ id: '2', label: '系统', order: 1, type: MenuType.Menu }),
  menu({ id: '2-1', label: '用户', order: 0, parentId: '2', router: '/users' }),
  menu({ id: '3', label: '孤立目录', order: 2, type: MenuType.Menu }),
];

describe('navigation/menu-tree', () => {
  it('默认保留带 router 的空目录（默认语义：可点击叶子入口）', () => {
    const items = buildMenuTree(fixtures);
    const keys = items.map((item) => (item as { key?: string }).key);
    // 「工作台」无子级但带 router → 以 router 为 key 保留
    expect(keys).toContain('/workspace');
    // 「孤立目录」无子级无 router → 丢弃
    expect(keys).not.toContain('3');
  });

  it('keepRoutedDirectories=false：空目录一律丢弃（旧行为）', () => {
    const items = buildMenuTree(fixtures, { keepRoutedDirectories: false });
    const keys = items.map((item) => (item as { key?: string }).key);
    expect(keys).not.toContain('/workspace');
  });

  it('图标经注入的 resolver 解析', () => {
    const items = buildMenuTree([menu({ id: '1', label: '工作台', order: 0, router: '/w', icon: 'DashboardOutlined' })], {
      resolveIcon: () => 'ICON' as unknown as React.ReactNode,
    });
    expect((items[0] as { icon?: unknown }).icon).toBe('ICON');
  });

  it('同层按 order 排序', () => {
    const items = buildMenuTree([
      menu({ id: 'b', label: 'B', order: 2, router: '/b' }),
      menu({ id: 'a', label: 'A', order: 1, router: '/a' }),
    ]);
    expect(items.map((i) => (i as { key?: string }).key)).toEqual(['/a', '/b']);
  });
});
