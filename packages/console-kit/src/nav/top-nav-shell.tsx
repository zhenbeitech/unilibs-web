/**
 * TopNavShell —— 纯顶部导航（2026-09-24 设计 §5.3；2026-09-25 修订：面包屑不进
 * 顶栏，宿主折叠面包屑经 contentTop 落内容区顶部右对齐）。
 * 主行（56px，全局 token）：brand + 模块条 + trailing；次行（48px，全局
 * token）：当前模块的横向菜单——分组作 popup submenu、叶直挂；单分组模块把叶子
 * 直接提升到次行，避免「模块→组→叶」三次点击。无侧栏：supportsCollapse=false、
 * fixSidebar/navTheme 对此模式无效果，内容区横向空间最大化。
 * 响应式：tablet/mobile 次行收起，经汉堡开整树抽屉（主行模块条保留）；mega 二维
 * 面板列为后续增强不在本期。
 */

import { useMemo } from 'react';
import { Layout, theme as antdTheme } from 'antd';
import { isOverlaySidebarEnabled } from '@zhenbei/unilibs-web-utils';
import type { NavShellProps } from './contracts';
import { NavMenu } from './nav-menu';
import { findNavModule, resolveActiveModuleKey } from './selection';
import {
  NAV_HEADER_HEIGHT,
  NAV_SUB_HEADER_HEIGHT,
  NavContentTopStrip,
  NavHeaderBar,
  NavHamburgerButton,
  NavModuleBar,
  NavOverlayDrawer,
  NavSectionedTree,
  navContentInnerStyle,
  navContentLayoutStyle,
  navContentPadding,
} from './shell-shared';
import { NavScrollModeProvider } from '@zhenbei/unilibs-antd-ui';

const { Content } = Layout;

export function TopNavShell(props: NavShellProps) {
  const {
    menu,
    brand,
    activeKey,
    onActivate,
    fixedHeader,
    scrollMode = 'viewport',
    navRegionsTheme: _navRegionsTheme,
    fallback,
    headerSlots,
    breadcrumb,
    responsive,
    content,
  } = props;
  const { screenMode, overlayOpen, onOverlayOpenChange } = responsive;
  const { token } = antdTheme.useToken();

  const isDesktop = screenMode === 'desktop';
  const overlayEnabled = isOverlaySidebarEnabled(screenMode);

  const activeModuleKey = useMemo(() => resolveActiveModuleKey(menu, activeKey), [menu, activeKey]);
  const activeModule = findNavModule(menu, activeModuleKey);

  const activate = (key: string) => {
    onActivate(key);
    if (!isDesktop) {
      onOverlayOpenChange(false);
    }
  };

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

  // 当前模块横向菜单：单分组模块把叶子直接提升到次行（设计 §5.3）
  const secondaryNodes = useMemo(() => {
    if (!activeModule) {
      return [];
    }
    const children = activeModule.children ?? [];
    if (children.length === 1) {
      const single = children[0];
      const grandChildren = single?.children;
      if (grandChildren?.length) {
        return grandChildren;
      }
    }
    return children;
  }, [activeModule]);

  const toggleNav = () => {
    onOverlayOpenChange(!overlayOpen); // 无侧栏折叠语义：非桌面开抽屉；桌面不渲染汉堡
  };

  return (
    <Layout style={{ minHeight: '100vh', background: token.colorBgLayout }}>
      {overlayEnabled && (
        <NavOverlayDrawer
          open={overlayOpen}
          onClose={() => onOverlayOpenChange(false)}
          themeConfig={_navRegionsTheme?.sidebar}
          brand={brand}
        >
          {fallback ?? <NavSectionedTree menu={menu} activeKey={activeKey} onActivate={activate} theme='light' />}
        </NavOverlayDrawer>
      )}

      <Layout style={navContentLayoutStyle(scrollMode)}>
        <NavHeaderBar
          screenMode={screenMode}
          fixedHeader={fixedHeader}
          height={NAV_HEADER_HEIGHT}
          hamburger={
            isDesktop ? undefined : <NavHamburgerButton screenMode={screenMode} collapsed={false} overlayOpen={overlayOpen} onToggle={toggleNav} />
          }
          leading={headerSlots?.leading}
          brand={brand}
          moduleBar={fallback ? null : <NavModuleBar modules={menu} activeModuleKey={activeModuleKey} onActivateModule={activateModule} />}
          trailing={headerSlots?.trailing}
        />
        {/* 次行：当前模块横向菜单（桌面专属；tablet/mobile 次行收起，抽屉兜底） */}
        {isDesktop && !fallback && secondaryNodes.length > 0 && (
          <div
            style={{
              flex: 'none',
              display: 'flex',
              alignItems: 'center',
              height: NAV_SUB_HEADER_HEIGHT,
              paddingInline: navContentPadding(screenMode),
              background: token.colorBgContainer,
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <div style={{ minWidth: 0, flex: '1 1 auto' }}>
              <NavMenu nodes={secondaryNodes} activeKey={activeKey} onActivate={activate} mode='horizontal' />
            </div>
          </div>
        )}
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
