import { MenuState, MenuType } from '../contracts/index';
import { canViewMenu, normalizeMenuAccess } from '../access/index';
import { buildMenuTree } from './menu-tree';
import type { BuildMenuTreeOptions } from './menu-tree';
import type { AccessSnapshot } from '../access/index';
import type { Menu } from '../contracts/index';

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
