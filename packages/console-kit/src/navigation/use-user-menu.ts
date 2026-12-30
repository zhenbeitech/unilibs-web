import { useMemo } from 'react';
import { UNAUTHENTICATED_SESSION, useSessionPort } from '@zhenbei/unilibs-react-runtime';
import { useMenuIconResolver } from '@zhenbei/unilibs-react-runtime';
import { useCurrentAccess } from '@zhenbei/unilibs-react-runtime';
import { projectUserMenu } from './menu-projection';
import type { BuildMenuTreeOptions } from './menu-tree';

/** 菜单投影选项（透传 buildMenuTree：空目录丢弃策略等） */
export function useUserMenu(options: Omit<BuildMenuTreeOptions, 'resolveIcon'> = {}) {
  const access = useCurrentAccess();
  const { menus } = useSessionPort() ?? UNAUTHENTICATED_SESSION;
  const resolveIcon = useMenuIconResolver();
  // options 若整体进依赖，默认参数 {} 每次渲染都是新引用，会击穿 memo——
  // 宿主 layout 的 openKeys effect 以 items 为依赖，引用抖动会让选中菜单无法收起
  const { keepRoutedDirectories, buttonTypeValue } = options;

  const projection = useMemo(() => {
    if (access.isLoading) {
      return {
        items: [],
        availableMenus: [],
      };
    }

    return projectUserMenu({
      menus,
      access,
      resolveIcon,
      keepRoutedDirectories,
      buttonTypeValue,
    });
  }, [access, menus, resolveIcon, keepRoutedDirectories, buttonTypeValue]);

  return {
    items: projection.items,
    availableMenus: projection.availableMenus,
    isLoading: access.isLoading,
    isAuthenticated: access.isAuthenticated,
    isError: access.isError,
  };
}
