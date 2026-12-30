/**
 * nav 域 shell 共享件（库内部件，导出供宿主组合/定制）。
 * 反模式红线（2026-09-24 设计 §十二）：导航区颜色只走 token + navRegionsTheme.sidebar
 * 注入；顶栏恒走全局 token，禁止写死色值；抽屉是全模式共用的非桌面出口。
 */

import { useMemo } from 'react';
import { Button, ConfigProvider, Drawer, Menu, Typography, theme as antdTheme } from 'antd';
import { CollapseSidebarIcon, ExpandSidebarIcon } from '@zhenbei/unilibs-icons';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import type { ThemeConfig } from 'antd';
import type { MenuProps } from 'antd';
import type { LayoutScreenMode, LayoutScrollMode } from '@zhenbei/unilibs-web-utils';
import type { NavMenuNode } from './contracts';
import { NavAnchor, NavMenu, isModifiedClick } from './nav-menu';
import { firstLeafPath } from './selection';

/** 顶栏高度（设计：主行 56px；top 次行 48px） */
export const NAV_HEADER_HEIGHT = 56;
export const NAV_SUB_HEADER_HEIGHT = 48;
/** rail 图标轨宽度（设计 §5.4：64px 常驻） */
export const NAV_RAIL_WIDTH = 64;
/** 侧栏品牌区高度（与顶栏 56px 精确齐平，消除错台感） */
export const NAV_SIDEBAR_HEADER_HEIGHT = 56;
/** trailing 槽内间距：36px 图标热区之间的最小呼吸位（2px 会贴死，badge/聚焦环撞邻） */
export const NAV_HEADER_TRAILING_GAP = 8;

/** 内容区留白跟随现状 p-2/p-4 口径（mobile 收窄） */
export function navContentPadding(screenMode: LayoutScreenMode) {
  return screenMode === 'mobile' ? 8 : 16;
}

/**
 * 右手内容列（header 之下的 Layout）样式随滚动模式二分（2026-10-08）：
 * viewport=锁定视口（height 100vh + overflow hidden，现状口径，内容区局部滚动）；
 * page=随内容生长（minHeight 100vh、不裁切），滚动交还文档级。
 * marginLeft 由各 shell 自行叠加（siderWidth/rail 宽/无）。
 */
export function navContentLayoutStyle(scrollMode: LayoutScrollMode): CSSProperties {
  if (scrollMode === 'page') {
    return { minHeight: '100vh', minWidth: 0, background: 'transparent' as const };
  }
  return { height: '100vh', minWidth: 0, overflow: 'hidden', background: 'transparent' as const };
}

/**
 * 内容区（Content）样式随滚动模式二分：viewport=弹性占满 + 局部滚动（现状口径）；
 * page=自然高度随流（滚动在文档级，填充件经 useNavScrollMode 同步回落自然高度）。
 */
export function navContentInnerStyle(screenMode: LayoutScreenMode, scrollMode: LayoutScrollMode): CSSProperties {
  if (scrollMode === 'page') {
    return { position: 'relative', padding: navContentPadding(screenMode) };
  }
  return { position: 'relative', minHeight: 0, flex: '1 1 0%', overflow: 'auto', padding: navContentPadding(screenMode) };
}

export interface NavHamburgerButtonProps {
  screenMode: LayoutScreenMode;
  /** 桌面态语义：classic/mixed=折叠、rail=收起次级栏、workspace=隐藏；top 无侧栏不渲染 */
  collapsed: boolean;
  overlayOpen: boolean;
  onToggle(): void;
}

/** 汉堡按钮：桌面切折叠/收起，非桌面切 overlay 抽屉（导航交互在库，通用规则 1） */
export function NavHamburgerButton({ screenMode, collapsed, overlayOpen, onToggle }: NavHamburgerButtonProps) {
  const isDesktop = screenMode === 'desktop';
  const icon = isDesktop
    ? collapsed
      ? <ExpandSidebarIcon />
      : <CollapseSidebarIcon />
    : overlayOpen
      ? <CollapseSidebarIcon />
      : <ExpandSidebarIcon />;

  return (
    <Button type='text' icon={icon} onClick={onToggle} aria-label='切换导航菜单' style={{ flex: 'none' }} />
  );
}

export interface NavHeaderBarProps {
  screenMode: LayoutScreenMode;
  fixedHeader: boolean;
  height?: number;
  /** 汉堡（可缺省：top 桌面态无侧栏） */
  hamburger?: ReactNode;
  /** headerSlots.leading（汉堡之后） */
  leading?: ReactNode;
  /** 品牌区（mixed/top 顶栏置 brand；classic/workspace 在侧栏内） */
  brand?: ReactNode;
  /** 模块条（mixed 主行 / top 主行） */
  moduleBar?: ReactNode;
  /** 面包屑或弹性区（headerSlots.center ?? breadcrumb） */
  center?: ReactNode;
  trailing?: ReactNode;
  /** 更轻的分隔（top 次行用） */
  subtle?: boolean;
}

/** 顶栏（恒全局 token：colorBgContainer + colorBorderSecondary，不吃 navTheme） */
export function NavHeaderBar({ screenMode, fixedHeader, height = NAV_HEADER_HEIGHT, hamburger, leading, brand, moduleBar, center, trailing, subtle = false }: NavHeaderBarProps) {
  const { token } = antdTheme.useToken();

  const surfaceStyle: CSSProperties = {
    position: fixedHeader ? 'sticky' : 'relative',
    top: fixedHeader ? 0 : undefined,
    zIndex: 10,
    flex: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    height,
    paddingInline: navContentPadding(screenMode),
    background: token.colorBgContainer,
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
  };

  // center 双形态（2026-09-25 修订）：带模块条的顶栏（top/mixed 虽已不再传 center）
  // 走弹性区；左侧栏族（classic/rail/workspace，无模块条）内联到汉堡之后居左对齐
  const inlineCenter = !moduleBar && center ? <div style={{ flex: 'none', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>{center}</div> : null;
  const flexCenter = moduleBar && center ? <div style={{ flex: '1 1 0%', minWidth: 0, overflow: 'hidden', paddingInline: 8 }}>{center}</div> : null;

  return (
    <div className={fixedHeader && !subtle ? 'unilibs-nav-header unilibs-nav-header--fixed' : 'unilibs-nav-header'} style={surfaceStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, flex: '1 1 auto' }}>
        {hamburger}
        {leading}
        {brand ? <div style={{ flex: 'none', display: 'flex', alignItems: 'center', paddingInline: 8 }}>{brand}</div> : null}
        {moduleBar ? <div style={{ minWidth: 0, flex: '1 1 auto' }}>{moduleBar}</div> : null}
        {inlineCenter}
      </div>
      {flexCenter}
      {trailing ? <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: NAV_HEADER_TRAILING_GAP }}>{trailing}</div> : null}
    </div>
  );
}

/**
 * 侧栏类导航区主题边界：宿主 navRegionsTheme.sidebar 注入原样生效；未注入时给
 * token 驱动的中性兜底（亮色=容器色），零写死色值。
 */
export function NavSidebarRegion({ themeConfig, children }: { themeConfig?: ThemeConfig; children: ReactNode }) {
  const { token } = antdTheme.useToken();

  const fallbackTheme = useMemo<ThemeConfig>(
    () => ({
      components: {
        Layout: { siderBg: token.colorBgContainer, triggerBg: token.colorBgContainer },
      },
    }),
    [token],
  );

  return <ConfigProvider theme={themeConfig ?? fallbackTheme}>{children}</ConfigProvider>;
}

export interface NavSidebarSurfaceProps {
  brand?: ReactNode;
  collapsed?: boolean;
  children: ReactNode;
}

/** 侧栏内表面：品牌头（56px 与顶栏齐平）+ 细分隔线 + 可滚动菜单体 */
export function NavSidebarSurface({ brand, collapsed = false, children }: NavSidebarSurfaceProps) {
  const { token } = antdTheme.useToken();

  return (
    <div
      className='unilibs-nav-sider-surface'
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        borderInlineEnd: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      {brand ? (
        <div
          className='unilibs-nav-sider-brand'
          style={{
            height: NAV_SIDEBAR_HEADER_HEIGHT,
            flex: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            paddingInline: collapsed ? 16 : 20,
            overflow: 'hidden',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          {brand}
        </div>
      ) : null}
      <div style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', paddingInline: 6, paddingBlock: 8 }}>{children}</div>
    </div>
  );
}

export interface NavContentTopStripProps {
  children?: ReactNode;
}

/**
 * 内容区顶部条（mixed/top 专属，2026-09-25 修订）：顶栏带菜单的模式把面包屑
 * 从顶栏撤到内容区——宿主折叠面包屑经 headerSlots.contentTop 传入，右对齐、
 * 随内容滚动；空内容不渲染（不占高度）。
 *
 * 2026-10-03 修订：不再独占一行——零高度行 + 可见溢出，芯片悬浮在内容区首行
 * 右上角（与页面自身头部同行）。此前整行占 24px + 4px 间距，页面头部（标题行/
 * 返回行）整体被压低近 30px，内容区顶部出现大片空白。
 */
export function NavContentTopStrip({ children }: NavContentTopStripProps) {
  if (!children) {
    return null;
  }

  return (
    <div
      data-nav-content-top=''
      style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-start', height: 0, flex: 'none' }}
    >
      {children}
    </div>
  );
}

export interface NavOverlayDrawerProps {
  open: boolean;
  onClose(): void;
  themeConfig?: ThemeConfig;
  brand?: ReactNode;
  children: ReactNode;
}

/** 非桌面整树/模块树抽屉（全模式共用一个开关语义；现状 Drawer 结构收编） */
export function NavOverlayDrawer({ open, onClose, themeConfig, brand, children }: NavOverlayDrawerProps) {
  return (
    <Drawer
      placement='left'
      onClose={onClose}
      open={open}
      closable={false}
      zIndex={1001}
      destroyOnHidden
      title={null}
      styles={{ body: { padding: 0, height: '100vh' }, header: { display: 'none' } }}
    >
      <NavSidebarRegion themeConfig={themeConfig}>
        <NavSidebarSurface brand={brand}>{children}</NavSidebarSurface>
      </NavSidebarRegion>
    </Drawer>
  );
}

export interface NavModuleBarProps {
  modules: Array<NavMenuNode>;
  activeModuleKey?: string;
  onActivateModule(moduleKey: string, firstLeafKey: string | undefined): void;
}

/**
 * 顶部模块条（antd Menu horizontal，恒全局 token）。模块不是路由：点击经
 * onActivateModule(模块, 首叶) 由 shell 决定落地（onActivate(firstLeafPath)）；
 * 有首叶的模块渲染真锚点（href=首叶路径，§3.3 模块入口同理）。
 */
export function NavModuleBar({ modules, activeModuleKey, onActivateModule }: NavModuleBarProps) {
  const items = useMemo(
    () =>
      modules.map((moduleNode) => {
        const firstLeaf = firstLeafPath(moduleNode);
        return {
          key: moduleNode.key,
          icon: moduleNode.icon,
          label: firstLeaf ? <NavAnchor href={firstLeaf}>{moduleNode.label}</NavAnchor> : moduleNode.label,
        };
      }),
    [modules],
  );

  const handleClick: MenuProps['onClick'] = ({ key, domEvent }) => {
    if (domEvent && isModifiedClick(domEvent as MouseEvent<HTMLElement>)) {
      return;
    }
    const moduleNode = modules.find((node) => node.key === String(key));
    onActivateModule(String(key), moduleNode ? firstLeafPath(moduleNode) : undefined);
  };

  return (
    <Menu
      mode='horizontal'
      theme='light'
      items={items}
      selectedKeys={activeModuleKey ? [activeModuleKey] : []}
      onClick={handleClick}
      style={{ minWidth: 0, background: 'transparent', borderBottom: 'none' }}
    />
  );
}

export interface NavSectionedTreeProps {
  menu: Array<NavMenuNode>;
  activeKey?: string;
  onActivate(key: string): void;
  theme: 'light' | 'dark';
  /** workspace 隐藏态等场景由外层控制派生 */
  deriveOpenKeys?: boolean;
}

/**
 * 模块分区树（整树抽屉 / workspace 侧栏共用）：模块作 section 标题 + 组内叶；
 * section 标题是模块入口，有首叶时渲染真锚点（§3.3）。
 */
export function NavSectionedTree({ menu, activeKey, onActivate, theme, deriveOpenKeys }: NavSectionedTreeProps) {
  const { token } = antdTheme.useToken();

  return (
    <>
      {menu.map((moduleNode) => {
        const firstLeaf = firstLeafPath(moduleNode);
        return (
          <div key={moduleNode.key} style={{ marginBlockEnd: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingInline: 16, paddingBlock: 6, color: token.colorTextSecondary, fontSize: token.fontSizeSM }}>
              {moduleNode.icon}
              {firstLeaf ? <NavAnchor href={firstLeaf}>{moduleNode.label}</NavAnchor> : <span>{moduleNode.label}</span>}
            </div>
            <NavMenu
              nodes={moduleNode.children ?? []}
              activeKey={activeKey}
              onActivate={onActivate}
              theme={theme}
              deriveOpenKeys={deriveOpenKeys}
            />
          </div>
        );
      })}
    </>
  );
}

/** 孤儿路由空态（mixed 二级栏等；文案为设计钉死口径） */
export function NavOrphanEmpty() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 24 }}>
      <Typography.Text type='secondary'>当前页面不在任何模块内</Typography.Text>
    </div>
  );
}
