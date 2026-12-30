import type { Key } from 'react';
import type { MenuProps } from 'antd';

type MenuItem = Required<MenuProps>['items'][number];
type MenuNode = MenuItem & {
  key?: Key;
  children?: Array<MenuItem>;
};

function isMenuKeyPrefix(menuKey: string, pathname: string) {
  return pathname === menuKey || pathname.startsWith(`${menuKey}/`);
}

export function resolveSelectedMenuKey(items: Array<MenuItem>, pathname: string): string | undefined {
  let bestMatch: string | undefined;

  const visit = (menuItems: Array<MenuItem>) => {
    for (const item of menuItems) {
      if (!item) continue;

      const menuNode = item as MenuNode;
      const key = typeof menuNode.key === 'string' ? menuNode.key : undefined;
      const children = menuNode.children;

      if (key === pathname) {
        bestMatch = key;
        return true;
      }

      if (key && isMenuKeyPrefix(key, pathname) && (!bestMatch || key.length > bestMatch.length)) {
        bestMatch = key;
      }

      if (children?.length && visit(children)) {
        return true;
      }
    }

    return false;
  };

  visit(items);
  return bestMatch;
}

export function getOpenKeys(items: Array<MenuItem>, selectedKey?: string): Array<string> {
  if (!selectedKey) {
    return [];
  }

  for (const item of items) {
    if (!item) continue;

    const menuNode = item as MenuNode;
    const key = typeof menuNode.key === 'string' ? menuNode.key : undefined;
    const children = menuNode.children;

    if (!key || !children?.length) {
      continue;
    }

    if (children.some((child) => (child as MenuNode).key === selectedKey)) {
      return [key];
    }

    const childKeys = getOpenKeys(children, selectedKey);
    if (childKeys.length > 0) {
      return [key, ...childKeys];
    }
  }

  return [];
}
