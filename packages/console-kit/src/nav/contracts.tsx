/**
 * 导航外壳契约（@zhenbei/unilibs-console-kit · nav 域，2026-09-24 console 多导航布局设计 §3.3）
 *
 * 契约不认任何宿主业务类型（Menu/MenuType/能力枚举都是宿主概念）：库只见
 * NavMenuNode 中立树，宿主经适配器把自家菜单映射成本树后传入（CONVENTIONS
 * 「端口化/零宿主耦合」准入）。五种布局模式（classic/mixed/top/rail/workspace）
 * 都是同一契约的实现，经 createNavLayoutRegistry 统一注册，宿主只认契约与
 * 模式枚举（NavLayoutMode 正本在 @zhenbei/unilibs-web-utils/navigation）。
 *
 * 主题两分（设计 §五.7）：侧栏类导航区走 theme + navRegionsTheme.sidebar 注入的
 * 宿主隔离主题；顶栏（各模式 header 区，含模块条、面包屑、trailing）恒走全局
 * token、不吃 navTheme——将来出现暗色顶栏需求再加 topbar 槽，不在本期预设。
 */

import type { ComponentType, ReactNode } from 'react';
import type { ThemeConfig } from 'antd';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import type { LayoutScreenMode, LayoutScrollMode } from '@zhenbei/unilibs-web-utils';

/** 导航树节点（中立形状）：叶子 key=路由路径（同时作为 <a href>），分组/模块=稳定 id */
export interface NavMenuNode {
  key: string;
  label: string;
  /** 渲染结果直收（宿主经自家 IconResolver 产出），库不认图标键名 */
  icon?: ReactNode;
  /** 可选前端轻量业务域分组名（展开侧栏时渲染为小标题，折叠态自动隐藏） */
  section?: string;
  children?: Array<NavMenuNode>;
}

export interface NavHeaderSlots {
  /** 汉堡之后、面包屑/模块条之前的宿主内容（当前为空，预留） */
  leading?: ReactNode;
  /**
   * 面包屑（顶栏弹性区）。仅左侧栏族（classic/rail/workspace）渲染；
   * 顶栏带菜单族（mixed/top）顶栏不渲染 center——宿主改经 contentTop 提供
   * 内容区折叠面包屑（2026-09-25 修订：顶栏空间让给模块条）。
   */
  center?: ReactNode;
  /**
   * 内容区顶部条（mixed/top 专属）：宿主折叠面包屑/上下文操作渲染在此，
   * 右对齐、随内容滚动；左侧栏族忽略。缺省回落 breadcrumb prop。
   */
  contentTop?: ReactNode;
  /** TierBadge/全屏/通知/设置/用户区（宿主 header 拆出） */
  trailing?: ReactNode;
  /** rail 模式图标轨底部的宿主入口（如设置按钮）；其余模式忽略 */
  railFooter?: ReactNode;
}

export interface NavShellResponsiveState {
  /** 复用 @zhenbei/unilibs-web-utils/layout 断点语义（768/992），由宿主响应式 hook 写入、五模式共用 */
  screenMode: LayoutScreenMode;
  /** 非桌面抽屉开关（全模式共用一个语义；抽屉内容各模式自定：整树或当前模块树） */
  overlayOpen: boolean;
  onOverlayOpenChange(open: boolean): void;
}

/**
 * 侧栏类导航区的宿主隔离主题注入（宿主的 sidebarThemeConfig/isolatedDarkSidebarTokens
 * 原样复用）。宿主未注入时库给 token 驱动的中性兜底，零写死色值。
 */
export interface NavRegionsTheme {
  sidebar?: ThemeConfig;
}

export interface NavShellProps {
  /** 过滤后的单源树（顶层=模块）；任何模式不自建第二份菜单数据 */
  menu: Array<NavMenuNode>;
  /** 品牌区（宿主 Logo 节点；库不认品牌名） */
  brand: ReactNode;
  /** 选中叶：URL 推导（activeMenuKey 覆盖 + 最长前缀匹配，现状口径），不落 store */
  activeKey?: string;
  /** 锚点点击后的 SPA 导航回调（宿主接 router.navigate；修饰键点击由浏览器原生接管） */
  onActivate(key: string): void;
  /**
   * 受控折叠。语义随模式：classic/mixed=侧栏折叠，rail=次级栏收起（!docked），
   * workspace=整体隐藏；top 无侧栏忽略。宿主按模式从各自 perMode 分片接线。
   */
  collapsed: boolean;
  onCollapsedChange(next: boolean): void;
  /** 导航区明暗（=现状 siderTheme 口径：全局暗色强制 dark）；只作用于侧栏类导航区 */
  theme: 'light' | 'dark';
  fixedHeader: boolean;
  /** 仅带侧栏模式消费（fixed=悬浮、sticky=随流）；top 模式忽略 */
  fixSidebar: boolean;
  /**
   * 内容区滚动模式（2026-10-08 加法式）。viewport=视口固定、仅内容区局部滚动、
   * 分页器钉在内容卡底部（缺省，与存量行为一致）；page=整页滚动、壳层随内容
   * 生长、分页器随流落页面末尾。写入 NavScrollModeProvider，填充件
   * （FillCard/TablePage 的视口实测）自动适配。缺省视作 'viewport'。
   */
  scrollMode?: LayoutScrollMode;
  /** 侧栏类导航区的宿主隔离主题注入；顶栏恒走全局 token，不设 topbar 槽 */
  navRegionsTheme?: NavRegionsTheme;
  /** 菜单 loading/error/未登录 兜底（现状 SidebarStatus 三态）；提供时替换菜单渲染区 */
  fallback?: ReactNode;
  headerSlots?: NavHeaderSlots;
  /** 面包屑（headerSlots.center 缺省时的回落内容） */
  breadcrumb?: ReactNode;
  responsive: NavShellResponsiveState;
  /** 页面内容区（宿主 Outlet，已包自己的 ProConfigProvider） */
  content: ReactNode;
}

export interface NavLayoutDefinition {
  mode: NavLayoutMode;
  /** 设置抽屉显示名 */
  label: string;
  description: string;
  /** 无侧栏模式 false（设置抽屉据此禁用 fixSidebar 等） */
  supportsCollapse: boolean;
  Shell: ComponentType<NavShellProps>;
}

export interface NavLayoutRegistry {
  get(mode: NavLayoutMode): NavLayoutDefinition | undefined;
  /** 注册顺序 = 设置抽屉选项顺序 */
  list(): Array<NavLayoutDefinition>;
}
