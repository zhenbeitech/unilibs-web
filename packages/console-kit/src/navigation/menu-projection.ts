import { MenuState, MenuType } from '@zhenbei/unilibs-react-runtime';
import { canViewMenu, normalizeMenuAccess } from '@zhenbei/unilibs-react-runtime';
import { buildMenuTree } from './menu-tree';
import type { BuildMenuTreeOptions } from './menu-tree';
import type { AccessSnapshot } from '@zhenbei/unilibs-react-runtime';
import type { Menu } from '@zhenbei/unilibs-react-runtime';

type AntMenuItem = Required<import('antd').MenuProps>['items'][number];

export interface MenuProjectionResult {
  items: Array<AntMenuItem>;
  availableMenus: Array<Menu>;
}

function toMenuRequirement(menu: Menu) {
  return normalizeMenuAccess(
    menu.rule
      ? {
          permissions: [menu.rule],
        }
      : undefined,
  );
}

export function projectUserMenu(
  params: {
    menus: Array<Menu>;
    access: AccessSnapshot;
  } & BuildMenuTreeOptions,
): MenuProjectionResult {
  const { menus, access, buttonTypeValue = MenuType.Button, ...treeOptions } = params;

  if (!access.isAuthenticated || menus.length === 0) {
    return {
      items: [],
      availableMenus: [],
    };
  }

  const availableMenus = menus.filter((menu) => {
    if (menu.state !== MenuState.Enabled || menu.type === buttonTypeValue) {
      return false;
    }

    return canViewMenu(access, toMenuRequirement(menu));
  });

  return {
    items: buildMenuTree(availableMenus, treeOptions),
    availableMenus,
  };
}
