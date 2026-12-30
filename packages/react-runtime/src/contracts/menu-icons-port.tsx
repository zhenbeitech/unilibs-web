/**
 * 菜单图标端口（Menu Icon Port）
 *
 * @description 图标集是产品资产，不进 kit：宿主持有自己的 ICON_MAP，
 * 在布局根部用 MenuIconProvider 注入 resolver。kit 的菜单树/投影/useUserMenu
 * 只消费 resolver，缺省返回 null（无图标）。
 */

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

export type MenuIconResolver = (iconName: string) => ReactNode | null;

const nullResolver: MenuIconResolver = () => null;

const MenuIconContext = createContext<MenuIconResolver>(nullResolver);

export function MenuIconProvider({ resolve, children }: { resolve: MenuIconResolver; children: ReactNode }) {
  return <MenuIconContext.Provider value={resolve}>{children}</MenuIconContext.Provider>;
}

export function useMenuIconResolver(): MenuIconResolver {
  return useContext(MenuIconContext);
}
