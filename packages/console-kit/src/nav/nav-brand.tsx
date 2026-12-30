import type { ComponentType } from 'react';
import type { LayoutScreenMode } from '@zhenbei/unilibs-web-utils';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';

import { Logo } from '@zhenbei/unilibs-antd-ui';

export interface NavBrandProps {
  /** 当前导航布局模式（决定品牌驻留位置与变体） */
  mode: NavLayoutMode;
  /** 侧栏类导航区明暗（= NavShellProps.theme；顶栏恒全局 token 亮色） */
  sidebarTheme: 'light' | 'dark';
}

/**
 * 折叠/响应式状态口：宿主接自家 layout store 的两路状态
 * （useLayoutStore().screenMode + useNavCollapsed(mode)），hook 签名经 (mode) 传入。
 */
export interface NavBrandCollapseState {
  screenMode: LayoutScreenMode;
  preferenceCollapsed: boolean;
}

export interface CreateNavBrandOptions {
  /** 品牌字样（宿主注入，各宿主唯一差异位是品牌名） */
  brandName: string;
  /**
   * 折叠/响应式状态口（宿主 hook）。缺省恒桌面展开——品牌恒 full
   * （预览/文档场景）；宿主接自家 perMode layout store 后行为与骨一致。
   */
  useCollapseState?: (mode: NavLayoutMode) => NavBrandCollapseState;
}

/** 缺省状态口返回值：恒桌面展开（品牌恒 full） */
const DESKTOP_EXPANDED: NavBrandCollapseState = { screenMode: 'desktop', preferenceCollapsed: false };

/**
 * 品牌节点工厂（壳的 brand 槽）。库不认品牌折叠语义，变体由宿主自响应
 * （unilibs-web nav 契约注意事项 5；2026-09-25 修订：mixed 品牌驻侧栏顶部对齐
 * classic 现状，顶栏不再放品牌）：
 * - top：无侧栏，品牌驻顶栏（恒全局 token）→ 恒 full、亮色；
 * - rail：品牌驻 64px 图标轨顶 → 恒 simple；
 * - classic/mixed/workspace：品牌驻侧栏 → 跟随折叠（tablet 80px 常驻视同折叠，
 *   对齐现状 sidebar.tsx 的 full/simple 切换口径）。
 *
 * 上移自三仓 console 壳件（宿主超集形态为骨、各宿主仅品牌名差，2026-10-07）：
 * 品牌名经工厂参数注入、折叠/响应式状态经 useCollapseState 口注入
 * （骨原读宿主 layout store 的两路状态），full/simple 判定逻辑逐字同骨。
 */
export function createNavBrand({ brandName, useCollapseState }: CreateNavBrandOptions): ComponentType<NavBrandProps> {
  const resolveState = useCollapseState ?? (() => DESKTOP_EXPANDED);

  function NavBrand({ mode, sidebarTheme }: NavBrandProps) {
    const { screenMode, preferenceCollapsed } = resolveState(mode);

    let type: 'full' | 'simple' = 'full';
    let theme: 'light' | 'dark' = 'light';
    if (mode === 'rail') {
      type = 'simple';
      theme = sidebarTheme;
    } else if (mode !== 'top') {
      type = screenMode === 'tablet' || preferenceCollapsed ? 'simple' : 'full';
      theme = sidebarTheme;
    }

    return <Logo type={type} theme={theme} brandName={brandName} />;
  }

  return NavBrand;
}
