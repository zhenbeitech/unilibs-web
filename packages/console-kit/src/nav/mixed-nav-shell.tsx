/**
 * MixedNavShell —— 顶部模块条 + 二级侧栏（2026-09-24 设计 §5.2，console 默认模式；
 * 2026-09-25 修订：brand 驻侧栏顶部对齐 classic 现状，顶栏只留汉堡+模块条
 * +trailing——顶栏空间还给模块条，侧栏顶部不再渲染模块名标题（顶栏高亮已表达）；
 * 面包屑不进顶栏，宿主折叠面包屑经 contentTop 落内容区顶部右对齐）。
 * 顶栏（56px，恒全局 token）：模块条 + trailing；
 * 点击模块 → onActivate(firstLeafPath(模块))——模块不是路由，目标叶从过滤后树深取
 * 第一个可见叶，能力回退天然成立、无需给模块根配 redirect。
 * 二级侧栏（208/80px，可折叠，吃 sidebar 隔离主题）只渲染当前模块的分组树；
 * tablet 二级栏 80px 常驻 + overlay 并存（现状口径）；mobile 二级栏让位整树抽屉。
 * 孤儿路由（activeModuleKey undefined）：模块条无高亮 + 二级栏空态，不保持上一模块。
 */

import { useMemo } from 'react';
import { Layout, theme as antdTheme } from 'antd';
import { SIDEBAR_COLLAPSED_WIDTH, getInlineSidebarWidth, isOverlaySidebarEnabled } from '@zhenbei/unilibs-web-utils';
import type { NavShellProps } from './contracts';
import { NavMenu } from './nav-menu';
import { findNavModule, resolveActiveModuleKey } from './selection';
import {
  NAV_HEADER_HEIGHT,
  NavContentTopStrip,
  NavHeaderBar,
  NavHamburgerButton,
  NavModuleBar,
  NavOrphanEmpty,
  NavOverlayDrawer,
  NavSectionedTree,
  NavSidebarRegion,
  NavSidebarSurface,
  navContentInnerStyle,
  navContentLayoutStyle,
} from './shell-shared';
import { NavScrollModeProvider } from '@zhenbei/unilibs-antd-ui';

const { Content, Sider } = Layout;

export function MixedNavShell(props: NavShellProps) {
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

  // 选中/模块态只从 URL 推导（pathname 纯函数），不落 store
  const activeModuleKey = useMemo(() => resolveActiveModuleKey(menu, activeKey), [menu, activeKey]);
  const activeModule = findNavModule(menu, activeModuleKey);

  const activate = (key: string) => {
    onActivate(key);
    if (!isDesktop) {
      onOverlayOpenChange(false);
    }
  };

  // 点模块 → 落地首个可见叶（能力回退天然成立）；非桌面同时唤起抽屉
  const activateModule = (_moduleKey: string, firstLeafKey: string | undefined) => {
    if (!firstLeafKey) {
      return;
    }
    if (isDesktop) {
      onActivate(firstLeafKey);
    } else {
      activate(firstLeafKey);
    }
  };

  const toggleNav = () => {
    if (isDesktop) {
      onCollapsedChange(!collapsed);
    } else {
      onOverlayOpenChange(!overlayOpen);
    }
  };

  const moduleBar = fallback ? null : <NavModuleBar modules={menu} activeModuleKey={activeModuleKey} onActivateModule={activateModule} />;

  const secondaryBody = (bodyCollapsed: boolean) => {
    if (fallback) {
      return fallback;
    }

    if (!activeModule) {
      return <NavOrphanEmpty />;
    }

    return <NavMenu nodes={activeModule.children ?? []} activeKey={activeKey} onActivate={activate} theme={theme} collapsed={bodyCollapsed} />;
  };

  return (
    <Layout style={{ minHeight: '100vh', background: token.colorBgLayout }}>
      {overlayEnabled && (
        <NavOverlayDrawer
          open={overlayOpen}
          onClose={() => onOverlayOpenChange(false)}
          themeConfig={navRegionsTheme?.sidebar}
          brand={brand}
        >
          {/* mobile 二级栏让位整树抽屉（全模式唯一 mobile 出口） */}
          {fallback ?? <NavSectionedTree menu={menu} activeKey={activeKey} onActivate={activate} theme={theme} />}
        </NavOverlayDrawer>
      )}

      {siderWidth > 0 && (
        <NavSidebarRegion themeConfig={navRegionsTheme?.sidebar}>
          <Sider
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
              {secondaryBody(effectiveCollapsed)}
            </NavSidebarSurface>
          </Sider>
        </NavSidebarRegion>
      )}

      <Layout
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
          moduleBar={moduleBar}
          trailing={headerSlots?.trailing}
        />
        <Content data-nav-scroll-mode={scrollMode} style={navContentInnerStyle(screenMode, scrollMode)}>
          {/* 顶栏带菜单：面包屑不进顶栏（空间让给模块条），宿主折叠面包屑落内容区顶部 */}
          <NavScrollModeProvider value={scrollMode}>
            <NavContentTopStrip>{headerSlots?.contentTop ?? breadcrumb}</NavContentTopStrip>
            {content}
          </NavScrollModeProvider>
        </Content>
      </Layout>
    </Layout>
  );
}
