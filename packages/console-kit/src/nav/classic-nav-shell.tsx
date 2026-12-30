/**
 * ClassicNavShell —— 经典侧边栏（现状壳的契约化收编，2026-09-24 设计 §5.1，非新增形态）。
 * 现状 app-layout（Drawer+Sider+Header 结构、sidebarThemeConfig 隔离主题经
 * navRegionsTheme.sidebar 注入）与 sidebar（antd Menu inline、选中/展开键派生合并、
 * 叶子真锚点）的骨架机制；全分组树常驻 208px 侧栏（折叠 80px、tablet 强制 80px 常驻
 * + overlay 并存）、悬停 tooltip、汉堡在 header leading、面包屑在 center。
 * 模块层在 classic 不可见（stripNavModuleLayer 保持两级树，渲染与现状对齐）；
 * 菜单数据源为 NavMenuNode 管道，loading/error/未登录沿用 fallback 插槽。
 */

import { useMemo } from 'react';
import { Layout, theme as antdTheme } from 'antd';
import { SIDEBAR_COLLAPSED_WIDTH, getInlineSidebarWidth, isOverlaySidebarEnabled } from '@zhenbei/unilibs-web-utils';
import type { NavShellProps } from './contracts';
import { NavMenu } from './nav-menu';
import { stripNavModuleLayer } from './selection';
import {
  NAV_HEADER_HEIGHT,
  NavHeaderBar,
  NavHamburgerButton,
  NavOverlayDrawer,
  NavSidebarRegion,
  NavSidebarSurface,
  navContentInnerStyle,
  navContentLayoutStyle,
} from './shell-shared';
import { NavScrollModeProvider } from '@zhenbei/unilibs-antd-ui';

const { Content, Sider } = Layout;

export function ClassicNavShell(props: NavShellProps) {
  const {
    menu,
    brand,
    activeKey,
    onActivate,
    collapsed,
    onCollapsedChange,
    theme,
    fixedHeader,
    fixSidebar,
    scrollMode = 'viewport',
    navRegionsTheme,
    fallback,
    headerSlots,
    breadcrumb,
    responsive,
    content,
  } = props;
  const { screenMode, overlayOpen, onOverlayOpenChange } = responsive;
  const { token } = antdTheme.useToken();

  const isDesktop = screenMode === 'desktop';
  const isTablet = screenMode === 'tablet';
  const overlayEnabled = isOverlaySidebarEnabled(screenMode);
  const siderWidth = getInlineSidebarWidth(screenMode, collapsed);
  const effectiveCollapsed = isTablet || collapsed;

  // 现状口径：模块层在 classic 不可见，两级树（分组→叶）常驻
  const navTree = useMemo(() => stripNavModuleLayer(menu), [menu]);

  const activate = (key: string) => {
    onActivate(key);
    if (!isDesktop) {
      onOverlayOpenChange(false); // 非桌面：路由跳转后自动收抽屉
    }
  };

  const toggleNav = () => {
    if (isDesktop) {
      onCollapsedChange(!collapsed);
    } else {
      onOverlayOpenChange(!overlayOpen);
    }
  };

  const menuBody = (
    <NavMenu nodes={navTree} activeKey={activeKey} onActivate={activate} theme={theme} collapsed={effectiveCollapsed} />
  );

  return (
    <Layout className='unilibs-nav-shell' style={{ minHeight: '100vh', background: token.colorBgLayout }}>
      {overlayEnabled && (
        <NavOverlayDrawer
          open={overlayOpen}
          onClose={() => onOverlayOpenChange(false)}
          themeConfig={navRegionsTheme?.sidebar}
          brand={brand}
        >
          {fallback ?? <NavMenu nodes={navTree} activeKey={activeKey} onActivate={activate} theme={theme} />}
        </NavOverlayDrawer>
      )}

      {siderWidth > 0 && (
        <NavSidebarRegion themeConfig={navRegionsTheme?.sidebar}>
          <Sider
            className='unilibs-nav-sider'
            width={siderWidth}
            collapsed={effectiveCollapsed}
            collapsedWidth={SIDEBAR_COLLAPSED_WIDTH}
            collapsible={isDesktop}
            theme={theme}
            trigger={null}
            style={{
              position: fixSidebar ? 'fixed' : 'sticky',
              left: 0,
              top: 0,
              bottom: 0,
              height: '100vh',
              overflow: 'auto',
              flexShrink: 0,
            }}
          >
            <NavSidebarSurface brand={brand} collapsed={effectiveCollapsed}>
              {fallback ?? menuBody}
            </NavSidebarSurface>
          </Sider>
        </NavSidebarRegion>
      )}

      <Layout
        className='unilibs-nav-main'
        style={{
          marginLeft: siderWidth,
          ...navContentLayoutStyle(scrollMode),
        }}
      >
        <NavHeaderBar
          screenMode={screenMode}
          fixedHeader={fixedHeader}
          height={NAV_HEADER_HEIGHT}
          hamburger={<NavHamburgerButton screenMode={screenMode} collapsed={collapsed} overlayOpen={overlayOpen} onToggle={toggleNav} />}
          leading={headerSlots?.leading}
          center={headerSlots?.center ?? breadcrumb}
          trailing={headerSlots?.trailing}
        />
        <Content data-nav-scroll-mode={scrollMode} style={navContentInnerStyle(screenMode, scrollMode)}>
          <NavScrollModeProvider value={scrollMode}>{content}</NavScrollModeProvider>
        </Content>
      </Layout>
    </Layout>
  );
}
