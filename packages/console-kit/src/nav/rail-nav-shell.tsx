/**
 * RailNavShell —— 双栏图标轨（Grafana 式，2026-09-24 设计 §5.4）。
 * 第一栏 64px 常驻图标轨（desktop）：brand 顶置 + 模块层图标 + 底部宿主入口
 * （headerSlots.railFooter）；activeModuleKey 高亮、hover Tooltip 显名。能力位天然
 * 同构——整模块被能力过滤则 rail 无此图标（零灰显死位）。
 * 第二栏次级栏（208px，吃 sidebar 隔离主题，复用 NavMenu 原语——不重写菜单 DOM）：
 * 点击 rail 图标 dock 出该模块分组树；再次点击当前图标或收起按钮收回
 * （collapsed 语义=收起，宿主接 perMode.rail.docked 持久化）。
 * 响应式：tablet 图标轨 64px 常驻、次级栏以 overlay 呈现；mobile 全抽屉化。
 */

import { useMemo } from 'react';
import { Layout, Tooltip, Typography, theme as antdTheme } from 'antd';
import { CollapseSidebarIcon } from '@zhenbei/unilibs-icons';
import { getInlineSidebarWidth, isOverlaySidebarEnabled } from '@zhenbei/unilibs-web-utils';
import type { CSSProperties, MouseEvent } from 'react';
import type { NavMenuNode, NavShellProps } from './contracts';
import { NavMenu, isModifiedClick } from './nav-menu';
import { findNavModule, firstLeafPath, resolveActiveModuleKey } from './selection';
import {
  NAV_HEADER_HEIGHT,
  NAV_RAIL_WIDTH,
  NavHeaderBar,
  NavHamburgerButton,
  NavOverlayDrawer,
  NavSectionedTree,
  NavSidebarRegion,
  NavSidebarSurface,
  navContentInnerStyle,
  navContentLayoutStyle,
} from './shell-shared';
import { NavScrollModeProvider } from '@zhenbei/unilibs-antd-ui';

const { Content, Sider } = Layout;

export function RailNavShell(props: NavShellProps) {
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
  const overlayEnabled = isOverlaySidebarEnabled(screenMode);
  const docked = !collapsed; // collapsed=true → 次级栏收起（宿主 perMode.rail.docked 持久化）
  const dockedWidth = getInlineSidebarWidth(screenMode, false); // desktop=208 / tablet=0（overlay 呈现）/ mobile=0

  const activeModuleKey = useMemo(() => resolveActiveModuleKey(menu, activeKey), [menu, activeKey]);
  const activeModule = findNavModule(menu, activeModuleKey);

  const activate = (key: string) => {
    onActivate(key);
    if (!isDesktop) {
      onOverlayOpenChange(false);
    }
  };

  const toggleNav = () => {
    if (isDesktop) {
      onCollapsedChange(!collapsed); // collapsed=收起；翻转 dock（collapsed' = !docked' = docked = !collapsed）
    } else {
      onOverlayOpenChange(!overlayOpen);
    }
  };

  const railSurfaceStyle: CSSProperties = {
    position: fixSidebar ? 'fixed' : 'sticky',
    left: 0,
    top: 0,
    bottom: 0,
    height: '100vh',
    overflow: 'auto',
    flexShrink: 0,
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
          {/* tablet=次级栏以 overlay 呈现（当前模块树）；mobile=全抽屉化（整树） */}
          {fallback ?? (
            <NavSectionedTree
              menu={screenMode === 'tablet' && activeModule ? [activeModule] : menu}
              activeKey={activeKey}
              onActivate={activate}
              theme={theme}
            />
          )}
        </NavOverlayDrawer>
      )}

      {screenMode !== 'mobile' && (
        <NavSidebarRegion themeConfig={navRegionsTheme?.sidebar}>
          <Sider width={NAV_RAIL_WIDTH} theme={theme} trigger={null} style={railSurfaceStyle}>
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
              <div
                style={{
                  height: 56,
                  flex: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  borderBottom: `1px solid ${token.colorBorderSecondary}`,
                }}
              >
                {brand}
              </div>
              <nav style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 4, paddingBlock: 8 }}>
                {(fallback ? [] : menu).map((moduleNode) => (
                  <RailItem
                    key={moduleNode.key}
                    moduleNode={moduleNode}
                    active={moduleNode.key === activeModuleKey}
                    screenMode={screenMode}
                    activeColorPrimary={token.colorPrimary}
                    activeColorBg={token.colorPrimaryBg}
                    idleColor={token.colorTextSecondary}
                    hoverColorBg={token.colorFillTertiary}
                    onActivate={activate}
                    onToggleDock={() => onCollapsedChange(!collapsed)}
                    onEnsureDocked={() => {
                      if (!docked) {
                        onCollapsedChange(false);
                      }
                    }}
                    onToggleOverlay={() => onOverlayOpenChange(!overlayOpen)}
                    onOpenOverlay={() => onOverlayOpenChange(true)}
                  />
                ))}
              </nav>
              {headerSlots?.railFooter ? (
                <div style={{ flex: 'none', display: 'flex', justifyContent: 'center', paddingBlock: 8 }}>{headerSlots.railFooter}</div>
              ) : null}
            </div>
          </Sider>
        </NavSidebarRegion>
      )}

      {isDesktop && docked && (
        <NavSidebarRegion themeConfig={navRegionsTheme?.sidebar}>
          <Sider
            width={dockedWidth}
            theme={theme}
            trigger={null}
            style={{ ...railSurfaceStyle, left: NAV_RAIL_WIDTH, overflow: 'auto' }}
          >
            <NavSidebarSurface>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingInline: 16, paddingBlock: 12 }}>
                <Typography.Text strong>{activeModule?.label}</Typography.Text>
                <CollapseSidebarIcon
                  role='button'
                  aria-label='收起次级栏'
                  onClick={() => onCollapsedChange(true)}
                  style={{ color: token.colorTextSecondary, cursor: 'pointer' }}
                />
              </div>
              {activeModule && (
                <NavMenu nodes={activeModule.children ?? []} activeKey={activeKey} onActivate={activate} theme={theme} />
              )}
            </NavSidebarSurface>
          </Sider>
        </NavSidebarRegion>
      )}

      <Layout
        style={{
          marginLeft: screenMode === 'mobile' ? 0 : NAV_RAIL_WIDTH + (isDesktop && docked ? dockedWidth : 0),
          ...navContentLayoutStyle(scrollMode),
        }}
      >
        <NavHeaderBar
          screenMode={screenMode}
          fixedHeader={fixedHeader}
          height={NAV_HEADER_HEIGHT}
          hamburger={<NavHamburgerButton screenMode={screenMode} collapsed={!docked} overlayOpen={overlayOpen} onToggle={toggleNav} />}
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

interface RailItemProps {
  moduleNode: NavMenuNode;
  active: boolean;
  screenMode: NavShellProps['responsive']['screenMode'];
  activeColorPrimary: string;
  activeColorBg: string;
  idleColor: string;
  hoverColorBg: string;
  onActivate(key: string): void;
  /** desktop：再次点击当前图标 → 收回/展开次级栏 */
  onToggleDock(): void;
  /** desktop：点击其他模块 → 确保次级栏展开 */
  onEnsureDocked(): void;
  /** tablet：再次点击当前图标 → 开/关 overlay 呈现的次级栏 */
  onToggleOverlay(): void;
  /** tablet：点击其他模块 → 唤起 overlay 呈现的次级栏 */
  onOpenOverlay(): void;
}

/** rail 图标项（自绘）：模块入口真锚点（href=首叶，§3.3）；点击当前模块=切换 dock */
function RailItem({ moduleNode, active, screenMode, activeColorPrimary, activeColorBg, idleColor, hoverColorBg, onActivate, onToggleDock, onEnsureDocked, onToggleOverlay, onOpenOverlay }: RailItemProps) {
  const firstLeaf = firstLeafPath(moduleNode);
  const isDesktop = screenMode === 'desktop';

  const { token } = antdTheme.useToken();
  const itemStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    marginInline: 'auto',
    borderRadius: token.borderRadius,
    fontSize: 18,
    color: active ? activeColorPrimary : idleColor,
    background: active ? activeColorBg : 'transparent',
  };

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isModifiedClick(event)) {
      return; // 修饰键交还浏览器原生行为（新标签打开首叶）
    }
    event.preventDefault();

    if (!firstLeaf) {
      return;
    }

    if (active) {
      // 再次点击当前图标：desktop 切 dock；tablet 切 overlay 次级栏
      if (isDesktop) {
        onToggleDock();
      } else {
        onToggleOverlay();
      }
      return;
    }

    if (isDesktop) {
      onEnsureDocked();
      onActivate(firstLeaf);
    } else {
      onActivate(firstLeaf);
      onOpenOverlay(); // tablet：次级栏以 overlay 呈现
    }
  };

  const anchor = (
    <a href={firstLeaf} onClick={handleClick} aria-label={moduleNode.label} aria-current={active ? 'page' : undefined} style={itemStyle}>
      {moduleNode.icon ?? <span style={{ fontSize: 14 }}>{moduleNode.label.slice(0, 1)}</span>}
    </a>
  );

  return (
    <Tooltip title={moduleNode.label} placement='right' mouseEnterDelay={0.2}>
      <div
        style={{ display: 'flex', justifyContent: 'center', paddingBlock: 2 }}
        onMouseEnter={(event) => {
          if (!active) {
            event.currentTarget.style.background = hoverColorBg;
            event.currentTarget.style.borderRadius = '8px';
          }
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.background = 'transparent';
        }}
      >
        {anchor}
      </div>
    </Tooltip>
  );
}
