import React from 'react';
import { Link } from '@tanstack/react-router';
import type { MenuIconResolver } from '@zhenbei/unilibs-react-runtime';
import type { MenuProps } from 'antd';
import type { Menu } from '@zhenbei/unilibs-react-runtime';

type AntMenuItem = Required<MenuProps>['items'][number];

export interface BuildMenuTreeOptions {
  /** 图标解析（宿主 ICON_MAP 经 MenuIconProvider/useMenuIconResolver 注入；缺省无图标） */
  resolveIcon?: MenuIconResolver;
  /**
   * 目录（type=1）无子级但带 router 时是否保留为可点击链接。
   * 默认 true：带 router 的目录是可点击叶子，丢弃会让入口消失；
   * 旧行为（一律丢弃空目录）的宿主显式传 false。
   */
  keepRoutedDirectories?: boolean;
  /**
   * 「按钮类」菜单的 type 数值（menu-projection 投影时排除，不进导航）。
   * 默认 2＝扁平口径家族 MenuType.Button；严格口径家族（Directory=1/Menu=2/Button=3）传 3。
   */
  buttonTypeValue?: number;
}

export function buildMenuTree(menus: Array<Menu>, options: BuildMenuTreeOptions = {}): Array<AntMenuItem> {
  const { resolveIcon, keepRoutedDirectories = true } = options;
  const childrenMap = new Map<string | null, Array<Menu>>();

  for (const menu of menus) {
    const parentId = menu.parentId || null;
    if (!childrenMap.has(parentId)) {
      childrenMap.set(parentId, []);
    }
    childrenMap.get(parentId)?.push(menu);
  }

  function buildLevel(parentId: string | null): Array<AntMenuItem> {
    const items = childrenMap.get(parentId) || [];
    const sorted = [...items].sort((a, b) => a.order - b.order);

    return sorted
      .map((menu) => {
        const children = childrenMap.has(menu.id) ? buildLevel(menu.id) : undefined;

        // type=1（两家族共享槽位：扁平口径 Menu / 严格口径 Directory）目录必须带子级；
        // 但带 router 的叶子是可点击链接，必须保留
        if (menu.type === 1 && !(keepRoutedDirectories && menu.router) && (!children || children.length === 0)) {
          return null;
        }

        const item: any = {
          key: children && children.length > 0 ? menu.id : menu.router || menu.id,
          icon: menu.icon && resolveIcon ? resolveIcon(menu.icon) : null,
        };

        if (children && children.length > 0) {
          item.label = menu.label;
          item.children = children;
          return item as AntMenuItem;
        }

        if (menu.router) {
          item.label = React.createElement(Link, { to: menu.router }, menu.label);
          return item as AntMenuItem;
        }

        item.label = menu.label;
        return item as AntMenuItem;
      })
      .filter((item): item is AntMenuItem => item !== null);
  }

  return buildLevel(null);
}
