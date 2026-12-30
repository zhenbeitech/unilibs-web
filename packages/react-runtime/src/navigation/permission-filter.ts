import { getPermissionCodes } from '../access/index';
import type { Menu, PermissionData } from '../contracts/index';

export function filterByPermissions(menus: Array<Menu>, permissions: Array<PermissionData>): Array<Menu> {
  const permissionCodes = getPermissionCodes(permissions);

  return menus.filter((menu) => {
    if (!menu.rule) {
      return true;
    }

    return permissionCodes.includes(menu.rule);
  });
}
